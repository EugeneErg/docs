# Two databases

One query is for both PostgreSQL and MySQL, and the point is not that it runs in both but that it gives the same answer. There are three cases, and there is no fourth in which the answer quietly differs:

1. **The databases agree.** The query is written as it is.
2. **They differ, and it can be made up for.** The compiler writes what gives the common answer.
3. **It cannot be.** The query is refused with the code E15 before it is sent.

## What is made up for

| | PostgreSQL alone | MySQL alone | Here |
|---|---|---|---|
| `2 / 3` of whole numbers | 0 | 0.6667 | 0.666666… |
| `1 / 0` | an error | NULL | an error |
| `ORDER BY` with NULLs | last | first | last; or said, `NULLS FIRST` |
| `'a' = 'A'` | false | true, by the usual collation | false; or `->caseInsensitive()` on the column |
| `CAST('12abc' AS integer)` | an error | 12 | an error |
| `GREATEST(1, NULL)` | 1 | NULL | 1 |
| January 31 + 1 month | February 28 | February 28 | an error, as in the standard |
| `UPDATE t SET a = b, b = a` | exchanges them | both become `b` | exchanges them |
| `INTERSECT`, `EXCEPT` with NULLs, inside a query | right | rows that are not there, a fault of MySQL 8.0 | right |
| `LEFT JOIN b ON b.id = a.id AND EXISTS (…)` | right | joins rows the condition is false for, a fault of MySQL 8.0 | right |
| `GROUP_CONCAT` of a long text | — | cut at 1024 bytes | whole |
| a number of a JSON text, `1.50` | 1.50 | 1.5 | 1.50 |

```php
use EugeneErg\Preparer\Sql;

$query = Sql::select("SELECT ROUND(2 / 3, 6) AS quotient, GREATEST(1, NULL) AS largest FROM {$users} LIMIT 1");
```
```json
[
  {"quotient":"0.666667","largest":1}
]
```

## What one has not

| Asked | Where it is not | What it gets |
|---|---|---|
| `RETURNING`, `MERGE` | MySQL | several queries of one transaction |
| `FULL JOIN`, `DISTINCT ON`, `WITH TIES`, `CUBE`, `GROUPING SETS` | MySQL | another query with the same rows |
| `CYCLE`, `SEARCH` of [a tree](./combining#a-tree) | MySQL | the way to each row, kept in columns of the tree |
| `TABLESAMPLE` | MySQL | a condition with `RAND()` |
| `FILTER`, `PERCENTILE_CONT`, `MODE`, `CORR`, `REGR_SLOPE` | MySQL | an expression that counts the same |
| `UPDATE … LIMIT`, `DELETE … LIMIT` | PostgreSQL | the rows are found and locked first |
| arrays, ranges, addresses | MySQL | a column of another type with a `CHECK` |
| `SET` | PostgreSQL | an array of its own `ENUM` |

You see what is sent: `$db->compile($query)->sql`.

## What is refused

What has no equal is not replaced by something near. In MySQL it is, for example, a partial index, a language of [the search](./values#search-in-texts), `NO KEY UPDATE`; in PostgreSQL a place of a new column, `AFTER name`.

```php
use EugeneErg\Preparer\Compiler\MySqlCompiler;
use EugeneErg\Preparer\Enum\LockMode;
use EugeneErg\Preparer\Query\SelectQuery;
use EugeneErg\Preparer\Source\Rows;

$keys = new SelectQuery(['id' => $orders->id], (new Rows())->from($orders)->lock(LockMode::NoKeyUpdate));

(new MySqlCompiler())->compile($keys);
```
```text
[E15] FOR NO KEY UPDATE . The dialect cannot do this, and it cannot be emulated without changing what it means.
```

A compiler works without a connection: a test can compile every query of a program for both databases and find what one of them cannot do.

## Versions

MySQL 8.0 and PostgreSQL 14 or newer. The library is tested on MySQL 8.0 and PostgreSQL 16: every query of its tests is run on both. The version comes from the connection, and a newer server gets the shorter, native form where there is one.
