# Getting started

## Install

```bash
composer require eugeneerg/preparer eugeneerg/preparer-pdo
```

PHP 8.2 or newer, PostgreSQL or MySQL 8.0, `pdo_pgsql` or `pdo_mysql`. `preparer` builds queries and knows no driver; [`preparer-pdo`](/preparer/packages/preparer-pdo) runs them. Until 1.0 a minor version may change what is public.

## The first query

```php
use EugeneErg\Preparer\Sql;

$query = Sql::select("SELECT name, email FROM users WHERE active = :active ORDER BY name", ['active' => true]);
```

It is a string of SQL, and it is parsed: a mistake in it is found before the database sees it. Run it:

<!-- not run -->
```php
use EugeneErg\PreparerPdo\Connection;

$db = new Connection(new PDO('pgsql:host=localhost;dbname=shop', 'user', 'password'));

$db->fetchAll($query);     // list<array<string, mixed>>
$db->fetchOne($query);     // the first row, or null
$db->fetchValue($query);   // its first column
```

```json
[
  {"name":"Ann","email":"ann@example.com"},
  {"name":"Bob","email":"bob@example.com"}
]
```

The connection says which database it is and of what version. There is nothing else to set up.

## Describe a table

With a description the columns have types, and the same query can be built of objects:

```php
use EugeneErg\Preparer\Schema\Column;
use EugeneErg\Preparer\Source\Table;

$users = new Table('users', columns: [
    'id'     => Column::integer()->identity()->primaryKey(),
    'name'   => Column::varchar(100),
    'email'  => Column::varchar(255)->unique(),
    'active' => Column::boolean()->default(true),
]);
```

::: code-group

```php [Objects]
use EugeneErg\Preparer\Query\SelectQuery;
use EugeneErg\Preparer\Source\Rows;

$rows = (new Rows())
    ->from($users)
    ->where($users->active->and($users->email->like('%@example.com')))
    ->orderBy($users->name);

$query = new SelectQuery(['name' => $users->name, 'letters' => $users->name->length()], $rows);
```

```php [A string]
$query = Sql::select("
    SELECT name, CHAR_LENGTH(name) AS letters
    FROM {$users}
    WHERE active AND email LIKE '%@example.com'
    ORDER BY name
");
```

:::

Both give the same SQL. Take what reads better: a fixed query is shorter as a string, one put together by conditions is easier with objects, and they mix: an object stands in a string as `{$users}`.

## What the compiler does for you

The orders of each user, how many and for how much:

::: code-group

```php [Objects]
$q = (new Rows())->from($users);
$own = $q->correlate($orders, $orders->user_id->equals($users->id));

$query = new SelectQuery([
    'name' => $users->name,
    'orders' => $own->count(),
    'spent' => $own->sum($orders->total),
], $q->orderBy($users->id));
```

```php [A string]
$query = Sql::select("
    SELECT u.name, o.count() AS orders, o.sum(o.total) AS spent
    FROM {$users} u
    CORRELATE {$orders} o ON o.user_id = u.id
    ORDER BY u.id
");
```

:::

```sql [PostgreSQL]
SELECT "t1"."name" AS "name", COALESCE("t2"."c1", 0) AS "orders", "t2"."c2" AS "spent"
FROM "users" AS "t1"
LEFT JOIN (SELECT COUNT(*) AS "c1", SUM("t3"."total") AS "c2", "t3"."user_id" AS "c3" FROM "orders" AS "t3" GROUP BY "t3"."user_id") AS "t2" ON "t2"."c3" = "t1"."id"
ORDER BY "t1"."id"
```

```json
[
  {"name":"Ann","orders":3,"spent":"170.00"},
  {"name":"Bob","orders":1,"spent":"70.00"},
  {"name":"Eve","orders":0,"spent":null}
]
```

No alias was written, no `GROUP BY`, no `COALESCE`: the subquery, its key and the zero of Eve are worked out from what was asked.

## Change something

```php
use EugeneErg\Preparer\Query\InsertQuery;
use EugeneErg\Preparer\Query\UpdateQuery;

$id = $db->fetchValue(
    (new InsertQuery($users))->set(['name' => 'Kim', 'email' => 'kim@example.com'])->returning(['id' => $users->id]),
);

$db->execute((new UpdateQuery($users))->set(['active' => false])->where($users->id->equals($id)));   // 1
```

`RETURNING` works in MySQL too, though MySQL has none.

## Next

- What a description of a table gives: [Tables](./tables).
- Conditions, order, pages: [Selecting](./selecting).
- Joins, and values of related rows: [Joins and subqueries](./subqueries).
- SQL in a string and what is added to it: [Queries as strings](./strings).
- Transactions, cursors, many rows: [Running](./running).
