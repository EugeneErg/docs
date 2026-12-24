# Selecting

`SelectQuery` is rows: where from, which of them, in what order. It has no list of columns. What to take of the rows is said last, by `select()`, and that is the query to run:

```php
use EugeneErg\Preparer\Query\SelectQuery;
use EugeneErg\Preparer\Sql;

$paid = (new SelectQuery())->from($orders)->where($orders->status->equals('paid'));

$query = $paid->select(['id' => $orders->id, 'total' => $orders->total]);
```
```sql [PostgreSQL]
SELECT "t1"."id" AS "id", "t1"."total" AS "total"
FROM "orders" AS "t1"
WHERE "t1"."status" = 'paid'
```

`$paid` has not changed. Two different lists can be taken of it, and [other queries](./subqueries) can read it:

```php
$query = $paid->select(['n' => $paid->count(), 'sum' => $paid->sum($orders->total)]);
```
```json
[
  {"n":2,"sum":"150.00"}
]
```

## Values

What a user gives never becomes a part of SQL. Every value of PHP next to a column is a parameter:

```php
$name = "O'Hara'; DROP TABLE users";
$query = (new SelectQuery())->from($users)->where($users->name->equals($name))->select(['id' => $users->id]);

$compiled = $db->compile($query);
echo json_encode($compiled->params);
```
```text
["O'Hara'; DROP TABLE users"]
```

In a string a value goes by a name, `:name`: see [Queries as strings](./strings#values).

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

$q = (new SelectQuery())->from($orders);

if ($filter['status'] !== null) {
    $q->where($orders->status->equals($filter['status']));
}

if ($filter['from'] !== null) {
    $q->where($orders->created_at->greaterOrEquals($filter['from']));
}

$q->where($orders->id->in(...$filter['ids']));

$query = $q->select(['id' => $orders->id]);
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
$query = (new SelectQuery())->from($orders)
    ->where(Sql::row($orders->user_id, $orders->status)->in([1, 'paid'], [2, 'new']))
    ->orderBy($orders->id)
    ->select(['id' => $orders->id]);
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

$query = (new SelectQuery())->from($orders)
    ->orderBy($orders->note, nulls: Nulls::First)
    ->orderBy($orders->total, desc: true)
    ->select(['id' => $orders->id, 'total' => $orders->total]);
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

`limit` and `offset` are of the rows, so they are given to the constructor:

```php
$query = (new SelectQuery(limit: 2, offset: 1))->from($orders)->orderBy($orders->id)->select(['id' => $orders->id]);
```
```json
[
  {"id":2},
  {"id":3}
]
```

A large offset is read and thrown away. The next page after a known row is cheaper, and an index serves it:

```php
$last = $db->fetchOne((new SelectQuery())->from($orders)->where($orders->id->equals(3))
    ->select(['id' => $orders->id, 'at' => $orders->created_at]));

$query = (new SelectQuery(limit: 2))->from($orders)
    ->where(Sql::row($orders->created_at, $orders->id)->less([$last['at'], $last['id']]))
    ->orderBy($orders->created_at, desc: true)->orderBy($orders->id, desc: true)
    ->select(['id' => $orders->id, 'at' => $orders->created_at]);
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

`new SelectQuery(distinct: true)` is `SELECT DISTINCT`. One row for each value, whole, is `distinctOn()`: the order says which row it is. The largest order of each user:

::: code-group

```php [Objects]
$query = (new SelectQuery())->from($orders)
    ->distinctOn($orders->user_id)
    ->orderBy($orders->user_id)->orderBy($orders->total, desc: true)
    ->select(['user' => $orders->user_id, 'id' => $orders->id, 'total' => $orders->total]);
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
$query = (new SelectQuery())->from($orders)->orderBy($orders->id)->select([
    'id' => $orders->id,
    'size' => Sql::case()->when($orders->total->greater(80), 'large')->when($orders->total->greater(40), 'middle')->else('small'),
]);
```
```json
[
  {"id":1,"size":"large"},
  {"id":2,"size":"middle"},
  {"id":3,"size":"middle"},
  {"id":4,"size":"small"}
]
```

## Locks

```php
use EugeneErg\Preparer\Enum\LockMode;
use EugeneErg\Preparer\Enum\LockWait;

$query = (new SelectQuery(limit: 1))->from($orders)
    ->where($orders->status->equals('new'))
    ->orderBy($orders->id)
    ->lock(LockMode::Update, LockWait::SkipLocked)
    ->select(['id' => $orders->id]);
```
```sql [PostgreSQL]
SELECT "t1"."id" AS "id"
FROM "orders" AS "t1"
WHERE "t1"."status" = 'new'
ORDER BY "t1"."id"
LIMIT 1 FOR UPDATE SKIP LOCKED
```

It makes sense in [a transaction](./running#transactions).
