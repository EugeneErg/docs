# Combining queries

## Union

`Union` puts the rows of several queries under each other. Columns meet by their names; one that a part has not is NULL there:

::: code-group

```php [Objects]
use EugeneErg\Preparer\Query\SelectQuery;
use EugeneErg\Preparer\Source\Rows;
use EugeneErg\Preparer\Source\Union;
use EugeneErg\Preparer\Sql;

$all = new Union(
    false,                    // true removes repeats, as UNION without ALL
    new SelectQuery(['kind' => Sql::value('user'), 'name' => $users->name], $users),
    new SelectQuery(['kind' => Sql::value('product'), 'name' => $products->name], $products),
);

$query = new SelectQuery($all->all(), (new Rows(limit: 4))->from($all)->orderBy($all->getString('name')));
```

```php [A string]
$query = Sql::select("
    SELECT 'user' AS kind, name FROM {$users}
    UNION ALL
    SELECT 'product', name FROM {$products}
    ORDER BY name
    LIMIT 4
");
```

:::

```json
[
  {"kind":"user","name":"Ann"},
  {"kind":"user","name":"Bob"},
  {"kind":"product","name":"Coffee"},
  {"kind":"product","name":"Cup"}
]
```

`Union::intersect(true, $a, $b)` is what both have, `Union::except(true, $a, $b)` what only the first has.

## The same rows twice

You never write `WITH` for the sake of `WITH`: the compiler does, when a query is read more than once. You say what is meant:

- `$q->copy()` is the same query counted once more;
- `$q->reuse()` is the same rows read once more, for a query with something random in it.

```php
use EugeneErg\Preparer\Enum\JoinType;

$paid = (new Rows())->from($orders)->where($orders->status->equals('paid'));
$next = $paid->copy();
$later = $next->of($orders);          // the orders inside the copy

$rows = (new Rows())
    ->from($paid)
    ->from($next, $later->user_id->equals($orders->user_id)->and($later->id->greater($orders->id)), JoinType::Left)
    ->orderBy($orders->id);

$query = new SelectQuery(['id' => $orders->id, 'next' => $later->id], $rows);
```
```sql [PostgreSQL]
WITH "w1" AS NOT MATERIALIZED (SELECT "t5"."id" AS "c1", "t5"."user_id" AS "c2" FROM "orders" AS "t5" WHERE "t5"."status" = 'paid') SELECT "t1"."c1" AS "id", "t3"."c1" AS "next"
FROM "w1" AS "t1"
LEFT JOIN "w1" AS "t3" ON ("t3"."c2" = "t1"."c2") AND ("t3"."c1" > "t1"."c1")
ORDER BY "t1"."c1"
```

## A tree

The only thing that needs `WITH RECURSIVE` has an object of its own: the first rows, and how to go from rows to the next ones.

```php
use EugeneErg\Preparer\Ddl\CreateTable;
use EugeneErg\Preparer\Query\InsertQuery;
use EugeneErg\Preparer\Schema\Column;
use EugeneErg\Preparer\Source\Recursive;
use EugeneErg\Preparer\Source\Table;
use EugeneErg\Preparer\Source\Values;

$sections = new Table('sections', columns: [
    'id' => Column::integer()->primaryKey(),
    'parent_id' => Column::integer()->nullable(),
    'name' => Column::varchar(50),
]);
$db->execute(new CreateTable($sections));
$db->execute(new InsertQuery($sections, new Values(
    ['id' => 1, 'parent_id' => null, 'name' => 'Kitchen'],
    ['id' => 2, 'parent_id' => 1, 'name' => 'Dishes'],
    ['id' => 3, 'parent_id' => 2, 'name' => 'Cups'],
)));
```

::: code-group

```php [Objects]
$tree = Recursive::of(
    new SelectQuery(['id' => $sections->id, 'depth' => Sql::value(0)], (new Rows())->from($sections)->where($sections->id->equals(1))),
    function (Recursive $tree) use ($sections) {
        $child = $sections->copy();

        return new SelectQuery(
            ['id' => $child->id, 'depth' => $tree->getInteger('depth')->plus(1)],
            (new Rows())->from($child)->from($tree, $child->parent_id->equals($tree->getInteger('id'))),
        );
    },
);
$query = new SelectQuery(
    ['id' => $tree->getInteger('id'), 'depth' => $tree->getInteger('depth')],
    (new Rows())->from($tree)->orderBy($tree->getInteger('depth')),
);
```

```php [A string]
$query = Sql::select("
    WITH RECURSIVE tree (id, depth) AS (
        SELECT s.id, 0 FROM {$sections} s WHERE s.id = 1
        UNION ALL
        SELECT c.id, t.depth + 1 FROM {$sections} c JOIN tree t ON c.parent_id = t.id
    )
    SELECT id, depth FROM tree ORDER BY depth
");
```

:::

```json
[
  {"id":1,"depth":0},
  {"id":2,"depth":1},
  {"id":3,"depth":2}
]
```

### Branch after branch

To print a tree, each row is followed by all that is under it:

```php
$db->execute(new InsertQuery($sections, new Values(
    ['id' => 4, 'parent_id' => 1, 'name' => 'Cutlery'],
    ['id' => 5, 'parent_id' => 4, 'name' => 'Spoons'],
)));
```

::: code-group

```php [Objects]
$tree = Recursive::of(
    (new Rows())->from($sections)->where($sections->id->equals(1))->select(['id' => $sections->id, 'name' => $sections->name]),
    function (Recursive $tree) use ($sections) {
        $child = $sections->copy();

        return (new Rows())->from($child)->from($tree, $child->parent_id->equals($tree->getInteger('id')))
            ->select(['id' => $child->id, 'name' => $child->name]);
    },
);
$query = (new Rows())->from($tree)->orderBy($tree->depthFirst('name'))->select(['name' => $tree->getString('name')]);
```

```php [A string]
$query = Sql::select("
    WITH RECURSIVE tree AS (
        SELECT s.id, s.name FROM {$sections} s WHERE s.id = 1
        UNION ALL
        SELECT c.id, c.name FROM {$sections} c JOIN tree t ON c.parent_id = t.id
    )
    SEARCH DEPTH FIRST BY name SET ord1
    SELECT name FROM tree ORDER BY ord1
");
```

:::

```json
[
  {"name":"Kitchen"},
  {"name":"Cutlery"},
  {"name":"Spoons"},
  {"name":"Dishes"},
  {"name":"Cups"}
]
```

- `breadthFirst('name')`, `SEARCH BREADTH FIRST`, is level after level.
- What is under two rows of one name gets mixed: name one more column, `depthFirst('name', 'id')`.

### A circle

If the kitchen is put into the cups, the tree has no end. Say what a row is known by, and it stops:

```php
$db->execute((new Rows())->from($sections)->where($sections->id->equals(1))->update($sections, ['parent_id' => 3]));
```

::: code-group

```php [Objects]
$tree = Recursive::of(
    (new Rows())->from($sections)->where($sections->id->equals(1))->select(['id' => $sections->id, 'name' => $sections->name]),
    function (Recursive $tree) use ($sections) {
        $child = $sections->copy();

        return (new Rows())->from($child)->from($tree, $child->parent_id->equals($tree->getInteger('id')))
            ->select(['id' => $child->id, 'name' => $child->name]);
    },
    cycle: ['id'],
);
$query = (new Rows())->from($tree)->orderBy($tree->depthFirst('id'))
    ->select(['name' => $tree->getString('name'), 'again' => $tree->looped()]);
```

```php [A string]
$query = Sql::select("
    WITH RECURSIVE tree AS (
        SELECT s.id, s.name FROM {$sections} s WHERE s.id = 1
        UNION ALL
        SELECT c.id, c.name FROM {$sections} c JOIN tree t ON c.parent_id = t.id
    )
    SEARCH DEPTH FIRST BY id SET ord1
    CYCLE id SET looped USING path
    SELECT name, looped AS again FROM tree ORDER BY ord1
");
```

:::

```json
[
  {"name":"Kitchen","again":false},
  {"name":"Dishes","again":false},
  {"name":"Cups","again":false},
  {"name":"Kitchen","again":true},
  {"name":"Cutlery","again":false},
  {"name":"Spoons","again":false}
]
```

The row met again shows where the circle is. If it is not needed, `->where($tree->looped()->not())`.

## Rows of PHP

An array is a source, too:

```php
$discounts = new Values(['category' => 'drinks', 'percent' => 10], ['category' => 'dishes', 'percent' => 25]);

$rows = (new Rows())
    ->from($products)
    ->from($discounts, $discounts->getString('category')->equals($products->category))
    ->orderBy($products->id);

$query = new SelectQuery(['name' => $products->name, 'percent' => $discounts->getInteger('percent')], $rows);
```
```json
[
  {"name":"Tea","percent":10},
  {"name":"Coffee","percent":10},
  {"name":"Cup","percent":25}
]
```

## Days without rows

A series of dates joined with the orders has the empty days as well:

```php
use EugeneErg\Preparer\Source\Series;

$day = Series::dates(new DateTimeImmutable('2026-04-01'), new DateTimeImmutable('2026-04-04'), new DateInterval('P1D'));
$q = (new Rows())->from($day)->from($orders, $orders->created_at->to(Column::date())->equals($day->value()), JoinType::Left);

$query = new SelectQuery(['day' => $day->value(), 'orders' => $q->count($orders->id)], $q->groupBy($day->value())->orderBy($day->value()));
```

The same in a string:

```php
$query = Sql::select("
    SELECT d.day, COUNT(o.id) AS orders
    FROM GENERATE_SERIES(DATE '2026-04-01', DATE '2026-04-04', INTERVAL '1' DAY) AS d (day)
    LEFT JOIN {$orders} o ON CAST(o.created_at AS date) = d.day
    GROUP BY d.day
    ORDER BY d.day
");
```

```json
[
  {"day":"2026-04-01 00:00:00","orders":1},
  {"day":"2026-04-02 00:00:00","orders":0},
  {"day":"2026-04-03 00:00:00","orders":2},
  {"day":"2026-04-04 00:00:00","orders":0}
]
```

`Series::numbers(1, 10)` counts numbers.
