# Recipes

## A list with filters and pages

Conditions of a form come one by one, and the number of all rows is a second list of the same query:

```php
use EugeneErg\Preparer\Query\SelectQuery;
use EugeneErg\Preparer\Source\Rows;

$input = ['search' => 'o', 'sort' => 'price', 'page' => 1];

$found = (new Rows())->from($products);

if ($input['search'] !== '') {
    $found->where($products->name->ilike('%' . addcslashes($input['search'], '%_\\') . '%'));
}

$total = $db->fetchValue(new SelectQuery(['n' => $found->count()], $found));

$page = (new Rows(limit: 20, offset: 20 * ($input['page'] - 1)))->from($found)
    ->orderBy(['name' => $products->name, 'price' => $products->price][$input['sort']])
    ->orderBy($products->id);

$query = new SelectQuery(['id' => $products->id, 'name' => $products->name, 'price' => $products->price], $page);
```
```json
[
  {"id":2,"name":"Coffee","price":"9.00"}
]
```

What may be sorted by is a list of columns, so a name from the request never gets into SQL. More: [Selecting](./selecting).

## A customer with totals

Several numbers of related rows, each counted by itself:

```php
$q = (new Rows())->from($users);
$own = $q->correlate($orders, $orders->user_id->equals($users->id));

$query = new SelectQuery([
    'name' => $users->name,
    'orders' => $own->count(),
    'paid' => $own->sum($orders->total, filter: $orders->status->equals('paid')),
    'last' => $own->max($orders->created_at),
], $q->orderBy($users->id));
```
```json
[
  {"name":"Ann","orders":3,"paid":"150.00","last":"2026-05-02 08:45:00"},
  {"name":"Bob","orders":1,"paid":null,"last":"2026-04-03 15:30:00"},
  {"name":"Eve","orders":0,"paid":null,"last":null}
]
```

More: [Values of related rows](./subqueries#values-of-related-rows).

## An order with its items in one query

```php
use EugeneErg\Preparer\Sql;

$lines = (new Rows())->from($items)->from($products, $products->id->equals($items->product_id));

$q = (new Rows())->from($orders);
$own = $q->correlate($lines, $items->order_id->equals($orders->id));

$query = new SelectQuery([
    'id' => $orders->id,
    'items' => $own->jsonArrayAgg(Sql::jsonObject(['name' => $products->name, 'quantity' => $items->quantity]), [$products->name]),
], $q->where($orders->id->equals(1)));

$row = $db->fetchOne($query);

echo count(json_decode($row['items'], true)), ' items';
```
```text
2 items
```

More: [JSON](./values#json).

## A queue of tasks

Several workers take tasks and none of them takes one twice or waits for another:

```php
use EugeneErg\Preparer\Enum\LockMode;
use EugeneErg\Preparer\Enum\LockWait;
use EugeneErg\Preparer\Query\UpdateQuery;
use EugeneErg\PreparerPdo\Connection;

$rows = (new Rows(limit: 1))->from($orders)
    ->where($orders->status->equals('new'))
    ->orderBy($orders->id)
    ->lock(LockMode::Update, LockWait::SkipLocked);

$next = new SelectQuery(['id' => $orders->id], $rows);

$db->transaction(function (Connection $db) use ($next, $orders) {
    $id = $db->fetchValue($next);

    if ($id !== null) {
        // the work itself, then
        $db->execute((new UpdateQuery($orders))->set(['status' => 'done'])->where($orders->id->equals($id)));
    }
});
```

More: [Locks](./selecting#locks).

## A counter by days

A visit is added to the row of its day; the first one of a day makes the row:

```php
use EugeneErg\Preparer\Ddl\CreateTable;
use EugeneErg\Preparer\Query\InsertQuery;
use EugeneErg\Preparer\Schema\Column;
use EugeneErg\Preparer\Source\Table;

$visits = new Table('visits', columns: ['day' => Column::date()->primaryKey(), 'n' => Column::integer()]);
$db->execute(new CreateTable($visits));

$visit = (new InsertQuery($visits))->set(['day' => new DateTimeImmutable('2026-04-01'), 'n' => 1]);
$visit->onConflictUpdate(['day'], ['n' => $visits->n->plus(1)]);

$db->execute($visit);
$db->execute($visit);

echo $db->fetchValue(new SelectQuery(['n' => $visits->n], $visits));
```
```text
2
```

More: [Insert or update](./writing#insert-or-update).

## Clean a large table

```php
use EugeneErg\Preparer\Query\DeleteQuery;

$portion = (new DeleteQuery($visits, limit: 5000))
    ->where($visits->day->less(new DateTimeImmutable('2026-01-01')))
    ->orderBy($visits->day);

while ($db->execute($portion) > 0) {
    // each portion is a transaction of its own, nobody waits long
}
```

More: [Delete](./writing#delete).

## Test queries without a database

Compile them for both databases and look for what is refused:

```php
use EugeneErg\Preparer\Compiler\MySqlCompiler;
use EugeneErg\Preparer\Compiler\PostgresCompiler;

foreach ([new PostgresCompiler(), new MySqlCompiler()] as $compiler) {
    foreach ([$query, $next, $visit, $portion] as $statement) {
        $compiler->compile($statement);     // PlacementException if it cannot be
    }
}
```

More: [Two databases](./databases).
