# Queries as strings

`Sql::select()` takes SQL and gives the same objects that you would build by hand. The string is parsed, so a mistake in it has a line and a column, and it goes to both databases: each gets it in its own words.

```php
use EugeneErg\Preparer\Sql;

$query = Sql::select("
    SELECT status, COUNT(*) AS n
    FROM {$orders}
    WHERE total > :min
    GROUP BY status
    HAVING n > 0
    ORDER BY n DESC, status
", ['min' => 30]);
```
```json
[
  {"status":"paid","n":2},
  {"status":"new","n":1}
]
```

| | Gives |
|---|---|
| `Sql::select('SELECT …')` | a query to run |
| `Sql::rows('FROM … WHERE …')` | rows for [another query](./subqueries#read-a-query), without a list |
| `Sql::insert()`, `Sql::update()`, `Sql::delete()` | a change |
| `Sql::statement()` | any of them, and DDL, rights, `MERGE` |

## Objects in a string

An object goes into the string as it is, `{$users}`. No name is made up for it: a column is `{$users}.name`. A name can be given as usual, and a table without a description can be named by a word:

```php
$query = Sql::select("
    SELECT u.name, SUM(o.total) AS spent
    FROM {$users} u
    JOIN {$orders} o ON o.user_id = u.id
    WHERE {$orders->status->in('paid', 'new')}
    GROUP BY u.id, u.name
    ORDER BY u.id
");
```
```sql [PostgreSQL]
SELECT "t1"."name" AS "name", SUM("t2"."total") AS "spent"
FROM "users" AS "t1"
INNER JOIN "orders" AS "t2" ON "t2"."user_id" = "t1"."id"
WHERE "t2"."status" IN ('paid', 'new')
GROUP BY "t1"."id", "t1"."name"
ORDER BY "t1"."id"
```

A part built of objects, as the condition here, and a part written in SQL are of one query.

A table may stand twice, under two names:

```php
$query = Sql::select("
    SELECT a.id, b.id AS next
    FROM {$orders} a
    JOIN {$orders} b ON b.user_id = a.user_id AND b.id = a.id + 1
");
```
```json
[
  {"id":1,"next":2}
]
```

## Values

A value is a parameter by its name, never a part of the text:

```php
$query = Sql::select("SELECT id FROM {$users} WHERE email = :email", ['email' => 'bob@example.com']);
```
```json
[
  {"id":2}
]
```

A name that is not given is asked for when the query is run. So one query is compiled once and run many times:

```php
$byStatus = Sql::select("SELECT id FROM {$orders} WHERE status = :status ORDER BY id");

$db->fetchAll($byStatus, ['status' => 'paid']);
$db->fetchAll($byStatus, ['status' => 'new']);
```

A list is for `IN`. An empty one finds nothing:

```php
$query = Sql::select("SELECT id FROM {$orders} WHERE id IN (:ids) ORDER BY id", ['ids' => [1, 2]]);
```
```json
[
  {"id":1},
  {"id":2}
]
```

A date and [an enum](./values#enums-of-php) of PHP are values too: `['since' => new DateTimeImmutable('2026-01-01'), 'status' => Status::Paid]`.

::: warning
PHP puts an ordinary variable into a string before anyone sees it: `"… WHERE name = '$name'"` is an injection here as anywhere. [The rule for PHPStan](./phpstan) finds these places.
:::

## What is added to SQL

A nested query stands where rows stand, in `FROM`, `JOIN`, `CORRELATE` and `WITH`, and has no `SELECT`: what is needed of it is seen from outside.

| Instead of | Write |
|---|---|
| `(SELECT MAX(total) FROM orders WHERE …)` as a value | `CORRELATE orders o ON o.user_id = u.id`, then `o.max(o.total)` |
| `(SELECT id, total FROM orders WHERE …) x` | `(FROM orders o WHERE …) x`, then `x.total` |
| `id IN (SELECT user_id FROM orders)` | `CORRELATE orders o`, then `u.id IN o.user_id` |
| `EXISTS (SELECT 1 FROM orders WHERE …)` | `EXISTS (FROM orders o WHERE …)`, or `EXISTS o` |
| `total > ALL (SELECT …)` | `o.every(u.total > o.total)` |

```php
$query = Sql::select("
    SELECT u.name, o.max(o.total) AS largest, o.some(o.status = 'new') AS waits
    FROM {$users} u
    CORRELATE {$orders} o ON o.user_id = u.id
    ORDER BY u.id
");
```
```json
[
  {"name":"Ann","largest":"100.00","waits":false},
  {"name":"Bob","largest":"70.00","waits":true},
  {"name":"Eve","largest":null,"waits":false}
]
```

A nested `SELECT` is an error that says what to write:

```php
Sql::select("SELECT name FROM {$users} WHERE id IN (SELECT user_id FROM orders)");
```
```text
A query stands in FROM and JOIN only. Write CORRELATE orders o ON …, then id IN o.user_id; for several values EXISTS (FROM orders o WHERE o.a = a AND o.b = b).
```

## One spelling

For each operation there is one: the standard's; if it has none, PostgreSQL's; if that has none, ours. The others are known and refused with the right one:

```php
Sql::select("SELECT DATE_FORMAT(created_at, '%Y') AS year FROM {$orders}");
```
```text
Write CAST(at AS text FORMAT 'DD.MM.YYYY') (one spelling per operation: docs/syntax.md, C5).
```

```php
Sql::select("SELECT id FROM {$users} WHERE name::text ~ '^A'");
```
```text
Write CAST(x AS type) (one spelling per operation: docs/syntax.md, C5).
```

So a query looks the same whoever wrote it. `LIMIT n OFFSET m` is the only exception: it is taken beside `FETCH FIRST n ROWS ONLY`.

## Mistakes

```php
Sql::select("SELECT name\nFROM {$users}\nWERE id = 1");
```
```text
Unexpected "i", expected TABLESAMPLE, NATURAL, ",", /correlate\b/, /(?:inner|left|right|full|cross)\b/, OUTER, JOIN, WHERE, GROUP, HAVING, WINDOW, ORDER, LIMIT, OFFSET, FETCH, FOR, UNION, INTERSECT, EXCEPT, ";" or end of input. At line 3, column 6: WERE ▸id = 1
```

```php
Sql::select("SELECT u.nmae FROM {$users} u");
```
```text
Table "users" has no column "nmae".
```

Comments are `-- to the end of the line` and `/* … */`.

The whole list of what is added, spelling by spelling: [syntax.md](https://github.com/EugeneErg/Preparer/blob/master/docs/syntax.md) (in Russian).
