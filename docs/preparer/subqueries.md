# Joins and subqueries

In SQL a value of a subquery is given a name inside, is listed there, and is read by that name outside, through every level in between. Here you name the value itself, wherever it lives, and the compiler carries it up.

## Join

`from()` takes a source, then a condition, then how to join. Inner is the default:

```php
use EugeneErg\Preparer\Enum\JoinType;
use EugeneErg\Preparer\Query\SelectQuery;
use EugeneErg\Preparer\Source\Rows;
use EugeneErg\Preparer\Sql;

$rows = (new Rows())
    ->from($users)
    ->from($orders, $orders->user_id->equals($users->id), JoinType::Left)
    ->orderBy($users->id)->orderBy($orders->id);

$query = new SelectQuery(['name' => $users->name, 'total' => $orders->total], $rows);
```
```json
[
  {"name":"Ann","total":"100.00"},
  {"name":"Ann","total":"50.00"},
  {"name":"Ann","total":"20.00"},
  {"name":"Bob","total":"70.00"},
  {"name":"Eve","total":null}
]
```

`Left`, `Right`, `Full`, `Inner`, and one more, `Correlate`, below. `FULL JOIN` works in MySQL as well.

## Read a query

Rows are a source as a table is. What is read of them needs no list:

::: code-group

```php [Objects]
$paid = (new Rows())->from($orders)->where($orders->status->equals('paid'));

$rows = (new Rows())
    ->from($users)
    ->from($paid, $orders->user_id->equals($users->id))
    ->orderBy($orders->id);

$query = new SelectQuery(['name' => $users->name, 'total' => $orders->total], $rows);
```

```php [A string]
$query = Sql::select("
    SELECT u.name, x.total
    FROM {$users} u
    JOIN (FROM {$orders} o WHERE o.status = 'paid') x ON x.user_id = u.id
    ORDER BY x.id
");
```

:::

```sql [PostgreSQL]
SELECT "t1"."name" AS "name", "t2"."c1" AS "total"
FROM "users" AS "t1"
INNER JOIN (SELECT "t3"."total" AS "c1", "t3"."user_id" AS "c2", "t3"."id" AS "c3" FROM "orders" AS "t3" WHERE "t3"."status" = 'paid') AS "t2" ON "t2"."c2" = "t1"."id"
ORDER BY "t2"."c3"
```

`$orders->total` lives in the subquery and is used outside of it. The column `"c2"` was made for it by the compiler, and would be made at each level if there were three.

## Values of related rows

To join is to multiply: an order with five items is five rows, and a sum over them counts it five times. `correlate()` attaches the rows of each parent without that. It neither removes parents nor repeats them; what is taken of the attached rows is one value for each parent:

::: code-group

```php [Objects]
$q = (new Rows())->from($orders);
$lines = $q->correlate($items, $items->order_id->equals($orders->id));

$query = new SelectQuery([
    'id' => $orders->id,
    'lines' => $lines->count(),
    'pieces' => $lines->sum($items->quantity),
], $q->orderBy($orders->id));
```

```php [A string]
$query = Sql::select("
    SELECT o.id, i.count() AS lines, i.sum(i.quantity) AS pieces
    FROM {$orders} o
    CORRELATE {$items} i ON i.order_id = o.id
    ORDER BY o.id
");
```

:::

```json
[
  {"id":1,"lines":2,"pieces":"15"},
  {"id":2,"lines":1,"pieces":"1"},
  {"id":3,"lines":1,"pieces":"2"},
  {"id":4,"lines":0,"pieces":null}
]
```

Take as many of them as needed: orders and items and letters of one user stand side by side and do not multiply each other.

### The last one

A limit of 1 makes it one row, and its columns can be read:

```php
$q = (new Rows())->from($users);
$q->correlate(
    (new Rows(limit: 1))->from($orders)->where($orders->user_id->equals($users->id))->orderBy($orders->created_at, desc: true),
);

$query = new SelectQuery(['name' => $users->name, 'last' => $orders->id, 'at' => $orders->created_at], $q->orderBy($users->id));
```
```sql [PostgreSQL]
SELECT "t1"."name" AS "name", "t2"."c1" AS "last", "t2"."c2" AS "at"
FROM "users" AS "t1"
LEFT JOIN LATERAL (SELECT "t3"."id" AS "c1", "t3"."created_at" AS "c2" FROM "orders" AS "t3" WHERE "t3"."user_id" = "t1"."id" ORDER BY "t3"."created_at" DESC LIMIT 1) AS "t2" ON TRUE
ORDER BY "t1"."id"
```
```json
[
  {"name":"Ann","last":4,"at":"2026-05-02 08:45:00"},
  {"name":"Bob","last":3,"at":"2026-04-03 15:30:00"},
  {"name":"Eve","last":null,"at":null}
]
```

`LATERAL` was not asked for: the compiler sees that the subquery reads the user next to it.

### The total of a group in another query

What is counted for a group is read by the queries beside it as any column is. Whose largest order is paid:

```php
$query = Sql::select("
    SELECT o.user_id, x.max(o.total) AS largest
    FROM (FROM {$orders} o GROUP BY o.user_id) x
    WHERE EXISTS (FROM {$orders} p WHERE p.user_id = o.user_id AND p.total = x.max(o.total) AND p.status = 'paid')
    ORDER BY o.user_id
");
```
```json
[
  {"user_id":1,"largest":"100.00"}
]
```

### Is there any

```php
$q = (new Rows())->from($users);
$own = $q->correlate($orders, $orders->user_id->equals($users->id));

$query = new SelectQuery(['name' => $users->name], $q->where($own->exists()->not()));
```
```sql [PostgreSQL]
SELECT "t1"."name" AS "name"
FROM "users" AS "t1"
WHERE NOT EXISTS (SELECT 1 FROM "orders" AS "t3" WHERE "t3"."user_id" = "t1"."id")
```

`$own->some($condition)` and `$own->every($condition)` ask of the rows, too. Their answer is yes or no, never "unknown": a NULL is no match. SQL's `NOT IN` and `ALL` lose rows without a word there.

## An aggregate of an aggregate

An aggregate counts the rows of the query it is asked of. So two levels are two queries. The largest number of orders one user has:

```php
$byUser = (new Rows())->from($orders)->groupBy($orders->user_id);
$q = (new Rows())->from($byUser);

$query = new SelectQuery(['most' => $q->max($byUser->count()), 'average' => $q->avg($byUser->count())->round(1)], $q);
```
```sql [PostgreSQL]
SELECT MAX("t1"."c1") AS "most", ROUND(CAST(AVG("t1"."c1") AS numeric), 1) AS "average"
FROM (SELECT COUNT(*) AS "c1" FROM "orders" AS "t2" GROUP BY "t2"."user_id") AS "t1"
```

## One number for all

Rows attached without a condition are the same for each row. The orders above the average of all:

```php
$all = $orders->copy();
$q = (new Rows())->from($orders);
$every = $q->correlate($all);

$query = new SelectQuery(['id' => $orders->id], $q->where($orders->total->greater($every->avg($all->total)))->orderBy($orders->id));
```
```sql [PostgreSQL]
SELECT "t1"."id" AS "id"
FROM "orders" AS "t1"
WHERE "t1"."total" > (SELECT AVG("t3"."total") FROM "orders" AS "t3")
ORDER BY "t1"."id"
```

## Is a value among the rows

SQL writes `IN (SELECT …)`. Here the rows are asked:

```php
$paid = (new Rows())->from($orders)->where($orders->status->equals('paid'));

$rows = (new Rows())->from($users)
    ->where($paid->some($orders->user_id->equals($users->id)));

$query = new SelectQuery(['name' => $users->name], $rows);
```
```json
[
  {"name":"Ann"}
]
```

A `SelectQuery` is always the whole query: it is no source and no value, and there is no way to put it inside another one. Only the parts of [a union](./combining#union) have lists of their own: they meet by their columns.

## What is refused

Where a query can be read in two ways, the compiler says so and does not choose. A column beside an aggregate:

```php
$q = (new Rows())->from($orders);

$db->fetchAll(new SelectQuery(['status' => $orders->status, 'n' => $q->count()], $q));
```
```text
[E5] Column "status". Add the value to groupBy() or aggregate it.
```

A table that is not in the query:

```php
$db->fetchAll(new SelectQuery(['name' => $users->name], $orders));
```
```text
[E2] Field "name" belongs to a source that is not in the query. Add the source with from().
```

The codes are listed in [the rules of placement](https://github.com/EugeneErg/Preparer/blob/master/docs/placement.md) (in Russian).
