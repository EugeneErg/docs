# Why a typed query builder

SQL written by hand is honest, and it is a string. A column renamed in the table stays in it until the query is run. A value taken out of a subquery has to be named inside, listed, and named again outside. A join added for one number doubles another. And the same text gives 0.6667 in MySQL and 0 in PostgreSQL.

The usual builders do not change that. They glue the same strings, `->where('o.status', …)`, `->selectRaw('SUM(o.total)')`, and know nothing of what is in them.

Here tables, values and queries are objects. This is a customer with the number of orders and their sum. SQL needs a subquery, a group and aliases for it; you need to say what you want:

```php
use EugeneErg\Preparer\Query\SelectQuery;
use EugeneErg\Preparer\Source\Rows;

$q = (new Rows())->from($users);
$own = $q->correlate($orders, $orders->user_id->equals($users->id));

$query = new SelectQuery([
    'name' => $users->name,
    'orders' => $own->count(),
    'spent' => $own->sum($orders->total),
], $q->orderBy($users->id));
```
```json
[
  {"name":"Ann","orders":3,"spent":"170.00"},
  {"name":"Bob","orders":1,"spent":"70.00"},
  {"name":"Eve","orders":0,"spent":null}
]
```

- **A value knows its type.** [`$users->emial`](./tables#reading-a-column) and `$users->email->plus(1)` are errors in the editor, in [PHPStan](./phpstan) and in PHP, not in production.
- **You name the value, the compiler carries it.** Through [subqueries](./subqueries), groupings and unions, with `LATERAL`, `HAVING` and `WITH` where they are needed.
- **It does not guess.** Where a query can be read in two ways, it is [refused](./subqueries#what-is-refused) with what to add.
- **One query, one answer.** The same in [PostgreSQL and MySQL](./databases): division, NULLs in an order, case of letters. What cannot be made the same is refused, not replaced.
- **SQL is not forbidden.** [Strings](./strings) are parsed into the same objects and mix with them.
- **One description of a table** for queries, [`CREATE TABLE` and its changes](./schema), rights, triggers.

## When not to use it

- **You want an ORM**: objects that load their relations and save themselves. That is [Doctrine ORM](https://www.doctrine-project.org/projects/orm.html), [Eloquent](https://laravel.com/docs/eloquent) or [Cycle](https://cycle-orm.dev/).
- **SQLite, SQL Server, Oracle.** Only PostgreSQL and MySQL 8 are here; [Doctrine DBAL](https://www.doctrine-project.org/projects/dbal.html) has them all.
- **A handful of plain queries.** PDO with prepared statements is enough.
- **You need something settled for years.** The library is young, and until 1.0 a minor version may change what is public.

How it differs from other builders, feature by feature: [Comparison](/preparer/comparison).
