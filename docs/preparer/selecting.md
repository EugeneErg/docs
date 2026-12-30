# Selecting

There are two things in a `SELECT`, and here they are two classes. `Rows` is rows: where from, which of them, in what order. `SelectQuery` is the query to run: a list of what to take, then the rows it is taken of, as in SQL itself:

```php
use EugeneErg\Preparer\Query\SelectQuery;
use EugeneErg\Preparer\Source\Rows;
use EugeneErg\Preparer\Sql;

$paid = (new Rows())->from($orders)->where($orders->status->equals('paid'));

$query = new SelectQuery(['id' => $orders->id, 'total' => $orders->total], $paid);
```
```sql [PostgreSQL]
SELECT "t1"."id" AS "id", "t1"."total" AS "total"
FROM "orders" AS "t1"
WHERE "t1"."status" = 'paid'
```

`Rows` has no list and is not run. So one and the same rows can be asked for two different lists, and [other queries](./subqueries) can read them:

```php
$query = new SelectQuery(['n' => $paid->count(), 'sum' => $paid->sum($orders->total)], $paid);
```
```json
[
  {"n":2,"sum":"150.00"}
]
```

At the end of a chain the same is written shorter:

```php
$query = (new Rows())->from($users)->where($users->active)->orderBy($users->id)->select(['id' => $users->id]);
```

A whole table needs no `Rows` around it, and neither does [a union](./combining#union); without rows at all it is one row:

```php
$query = new SelectQuery(['name' => $users->name], $users);
$query = new SelectQuery(['now' => Sql::now()]);
```

## Values

What a user gives never becomes a part of SQL. Every value of PHP next to a column is a parameter:

```php
$name = "O'Hara'; DROP TABLE users";
$query = new SelectQuery(['id' => $users->id], (new Rows())->from($users)->where($users->name->equals($name)));

$compiled = $db->compile($query);
echo json_encode($compiled->params);
```
```text
["O'Hara'; DROP TABLE users"]
```

In a string a value goes by a name, `:name`: see [Queries as strings](./strings#values).

## Arrays and lists inside a row

A row need not be flat. An array in the list is an array in the row:

```php
$q = (new Rows())->from($orders)->from($users, $users->id->equals($orders->user_id));

$query = new SelectQuery([
    'id' => $orders->id,
    'user' => ['id' => $users->id, 'name' => $users->name],
], $q->where($orders->id->equals(1)));
```
```json
[
  {"id":1,"user":{"id":1,"name":"Ann"}}
]
```

Related rows come as a list. It is one query, not one for each user, and a user without orders has an empty list:

::: code-group
```php [Objects]
$q = (new Rows())->from($users);
$own = $q->correlate((new Rows())->from($orders)->where($orders->user_id->equals($users->id))->orderBy($orders->id));

$query = new SelectQuery([
    'name' => $users->name,
    'orders' => $own->list(['id' => $orders->id, 'total' => $orders->total]),
], $q->orderBy($users->id));
```
```php [A string]
$query = Sql::select("
    SELECT u.name, x.list(o.id, o.total) AS orders
    FROM {$users} u CORRELATE (FROM {$orders} o WHERE o.user_id = u.id ORDER BY o.id) x
    ORDER BY u.id
");
```
:::
```json
[
  {"name":"Ann","orders":[{"id":1,"total":"100.00"},{"id":2,"total":"50.00"},{"id":4,"total":"20.00"}]},
  {"name":"Bob","orders":[{"id":3,"total":"70.00"}]},
  {"name":"Eve","orders":[]}
]
```

The values have the types they have anywhere else: a decimal is a `string`, a date is a `DateTimeImmutable`. A list may have lists inside. In a string an array is `ROW(u.id, u.name) AS "user"`.

## Conditions

| Objects | A string |
|---|---|
| `->equals(5)`, `->notEquals(5)`, `->less()`, `->greaterOrEquals()`… | `=`, `<>`, `<`, `>=` |
| `->in(1, 2)`, `->in(...$ids)` | `IN (1, 2)` |
| `->between(1, 5)` | `BETWEEN 1 AND 5` |
| `->like('a%')`, `->ilike('a%')` | `LIKE 'a%'`, `ILIKE 'a%'` |
| `->isNull()`, `->same($x)` | `IS NULL`, `IS NOT DISTINCT FROM x` |
| `->and()`, `->or()`, `->not()` | `AND`, `OR`, `NOT` |

Several `where()` are joined by AND. So conditions of a form are added one by one:

```php
$filter = ['status' => 'paid', 'from' => null, 'ids' => [1, 2, 3]];

$q = (new Rows())->from($orders);

if ($filter['status'] !== null) {
    $q->where($orders->status->equals($filter['status']));
}

if ($filter['from'] !== null) {
    $q->where($orders->created_at->greaterOrEquals($filter['from']));
}

$q->where($orders->id->in(...$filter['ids']));

$query = new SelectQuery(['id' => $orders->id], $q);
```
```sql [PostgreSQL]
SELECT "t1"."id" AS "id"
FROM "orders" AS "t1"
WHERE "t1"."status" = 'paid' AND "t1"."id" IN (1, 2, 3)
```

An empty list is no mistake: nothing is in it, and `->in(...[])` is `FALSE`.

`$users->name->equals(null)` is refused by PHP: in SQL it would never be true. A NULL is asked for by `isNull()`, or by `same()`, for which it is a value like the others.

### Several values as one

```php
$rows = (new Rows())->from($orders)
    ->where(Sql::row($orders->user_id, $orders->status)->in([1, 'paid'], [2, 'new']))
    ->orderBy($orders->id);

$query = new SelectQuery(['id' => $orders->id], $rows);
```
```sql [PostgreSQL]
SELECT "t1"."id" AS "id"
FROM "orders" AS "t1"
WHERE (("t1"."user_id" = 1) AND ("t1"."status" = 'paid')) OR (("t1"."user_id" = 2) AND ("t1"."status" = 'new'))
ORDER BY "t1"."id"
```

## Order

```php
use EugeneErg\Preparer\Enum\Nulls;

$rows = (new Rows())->from($orders)
    ->orderBy($orders->note, nulls: Nulls::First)
    ->orderBy($orders->total, desc: true);

$query = new SelectQuery(['id' => $orders->id, 'total' => $orders->total], $rows);
```

::: code-group

```sql [PostgreSQL]
SELECT "t1"."id" AS "id", "t1"."total" AS "total"
FROM "orders" AS "t1"
ORDER BY "t1"."note" NULLS FIRST, "t1"."total" DESC
```

```sql [MySQL]
SELECT `t1`.`id` AS `id`, `t1`.`total` AS `total`
FROM `orders` AS `t1`
ORDER BY `t1`.`note`, `t1`.`total` DESC
```

:::

Where NULLs go when nothing is said is left by the standard to the database, and the two differ. Here it is as in PostgreSQL in both: last, and first when descending.

## Pages

`limit` and `offset` are of the rows, so they are given to `Rows`:

```php
$query = new SelectQuery(['id' => $orders->id], (new Rows(limit: 2, offset: 1))->from($orders)->orderBy($orders->id));
```
```json
[
  {"id":2},
  {"id":3}
]
```

Both may be given when the query is run, one query for every page:

```php
$page = (new Rows(limit: Sql::param('n'), offset: Sql::param('from')))->from($orders)->orderBy($orders->id)->select(['id' => $orders->id]);

echo json_encode($db->fetchAll($page, ['n' => 2, 'from' => 2]));
```
```text
[{"id":3},{"id":4}]
```

A large offset is read and thrown away. The next page after a known row is cheaper, and an index serves it:

```php
$last = $db->fetchOne(new SelectQuery(['id' => $orders->id, 'at' => $orders->created_at], (new Rows())->from($orders)->where($orders->id->equals(3))));

$rows = (new Rows(limit: 2))->from($orders)
    ->where(Sql::row($orders->created_at, $orders->id)->less([$last['at'], $last['id']]))
    ->orderBy($orders->created_at, desc: true)->orderBy($orders->id, desc: true);

$query = new SelectQuery(['id' => $orders->id, 'at' => $orders->created_at], $rows);
```
```sql [PostgreSQL]
SELECT "t1"."id" AS "id", "t1"."created_at" AS "at"
FROM "orders" AS "t1"
WHERE ("t1"."created_at", "t1"."id") < ('2026-04-03 15:30:00', 3)
ORDER BY "t1"."created_at" DESC, "t1"."id" DESC
LIMIT 2
```

`ties: true` adds all the rows equal to the last one, `FETCH FIRST 3 ROWS WITH TIES`.

## Without repeats

`new Rows(distinct: true)` is `SELECT DISTINCT`. One row for each value, whole, is `distinctOn()`: the order says which row it is. The largest order of each user:

::: code-group

```php [Objects]
$rows = (new Rows())->from($orders)
    ->distinctOn($orders->user_id)
    ->orderBy($orders->user_id)->orderBy($orders->total, desc: true);

$query = new SelectQuery(['user' => $orders->user_id, 'id' => $orders->id, 'total' => $orders->total], $rows);
```

```php [A string]
$query = Sql::select("
    SELECT DISTINCT ON (user_id) user_id AS user, id, total
    FROM {$orders}
    ORDER BY user_id, total DESC
");
```

:::

```json
[
  {"user":1,"id":1,"total":"100.00"},
  {"user":2,"id":3,"total":"70.00"}
]
```

`DISTINCT ON` is PostgreSQL's; MySQL gets a `ROW_NUMBER()` that means the same.

## By a condition

```php
$query = new SelectQuery([
    'id' => $orders->id,
    'size' => Sql::case()->when($orders->total->greater(80), 'large')->when($orders->total->greater(40), 'middle')->else('small'),
], (new Rows())->from($orders)->orderBy($orders->id));
```
```json
[
  {"id":1,"size":"large"},
  {"id":2,"size":"middle"},
  {"id":3,"size":"middle"},
  {"id":4,"size":"small"}
]
```

## Some rows by chance

About 10 percent of a big table, without sorting it:

::: code-group

```php [Objects]
$some = $orders->sample(10);
$query = (new Rows())->from($some)->select(['id' => $some->id]);
```

```php [A string]
$query = Sql::select("SELECT o.id FROM {$orders} o TABLESAMPLE BERNOULLI (10)");
```

:::

Each row is taken or not by itself, so there may be a little more or less of them. `seed: 5` gives the same ones again, `pages: true` takes whole pages of the table: faster and less even. MySQL has no `TABLESAMPLE`, there the whole table is read.

## Locks

```php
use EugeneErg\Preparer\Enum\LockMode;
use EugeneErg\Preparer\Enum\LockWait;

$rows = (new Rows(limit: 1))->from($orders)
    ->where($orders->status->equals('new'))
    ->orderBy($orders->id)
    ->lock(LockMode::Update, LockWait::SkipLocked);

$query = new SelectQuery(['id' => $orders->id], $rows);
```
```sql [PostgreSQL]
SELECT "t1"."id" AS "id"
FROM "orders" AS "t1"
WHERE "t1"."status" = 'new'
ORDER BY "t1"."id"
LIMIT 1 FOR UPDATE SKIP LOCKED
```

It makes sense in [a transaction](./running#transactions).
