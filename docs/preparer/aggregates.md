# Groups and windows

## Groups

An aggregate belongs to a query: `$q->count()` counts the rows of `$q`.

::: code-group

```php [Objects]
use EugeneErg\Preparer\Query\SelectQuery;
use EugeneErg\Preparer\Source\Rows;
use EugeneErg\Preparer\Sql;

$q = (new Rows())->from($orders);

$query = new SelectQuery([
    'status' => $orders->status,
    'orders' => $q->count(),
    'total' => $q->sum($orders->total),
    'large' => $q->count(filter: $orders->total->greater(60)),
], $q->groupBy($orders->status)->orderBy($orders->status));
```

```php [A string]
$query = Sql::select("
    SELECT status, COUNT(*) AS orders, SUM(total) AS total, COUNT(*) FILTER (WHERE total > 60) AS large
    FROM {$orders}
    GROUP BY status
    ORDER BY status
");
```

:::

```json
[
  {"status":"cancelled","orders":1,"total":"20.00","large":0},
  {"status":"new","orders":1,"total":"70.00","large":1},
  {"status":"paid","orders":2,"total":"150.00","large":1}
]
```

`filter:` is of every aggregate; MySQL, which has no `FILTER`, gets a `CASE`. A condition on an aggregate goes to `HAVING` by itself:

```php
$q = (new Rows())->from($orders)->groupBy($orders->user_id);
$query = new SelectQuery(['user' => $orders->user_id], $q->where($q->count()->greater(1)));
```
```sql [PostgreSQL]
SELECT "t1"."user_id" AS "user"
FROM "orders" AS "t1"
GROUP BY "t1"."user_id"
HAVING COUNT(*) > 1
```

## Aggregates

| Objects | A string | |
|---|---|---|
| `count()`, `count($x, distinct: true)` | `COUNT(*)`, `COUNT(DISTINCT x)` | 0 over no rows |
| `sum()`, `avg()`, `min()`, `max()` | the same | NULL over no rows |
| `stringAgg($x, ', ', [$order])` | `LISTAGG(x, ', ') WITHIN GROUP (ORDER BY …)` | nothing is cut, in MySQL either |
| `arrayAgg($x)` | `ARRAY_AGG(x)` | a list in PHP |
| `boolAnd()`, `boolOr()` | `EVERY(x)`, `SOME(x)` | |
| `median($x)`, `percentileCont($x, 0.9)`, `percentileDisc($x, 0.9)` | `PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY x)` | MySQL has none: worked out there |
| `mode($x)` | `MODE() WITHIN GROUP (ORDER BY x)` | the most frequent |
| `count([$x, $y], distinct: true)` | `COUNT(DISTINCT x, y)` | different pairs |
| `anyValue($x)` | `ANY_VALUE(x)` | of any row |
| `corr($x, $y)`, `covariance()`, `stdDev()`, `variance()` | `CORR(x, y)`, `COVAR_SAMP`, `STDDEV_SAMP`, `VAR_SAMP` | `population: true` is `COVAR_POP`, `STDDEV_POP`, `VAR_POP` |
| `regression($y, $x)->slope()`, `->intercept()`, `->r2()`… | `REGR_SLOPE(y, x)`, `REGR_INTERCEPT`, `REGR_R2`… | the line through points |
| `jsonArrayAgg()`, `jsonObjectAgg()` | `JSON_ARRAYAGG(x)`, `JSON_OBJECTAGG(k VALUE x)` | |

```php
$q = (new Rows())->from($orders);
$q->from($users, $users->id->equals($orders->user_id));

$query = new SelectQuery([
    'name' => $users->name,
    'orders' => $q->stringAgg($orders->id->toString(), ', ', [$orders->id]),
    'median' => $q->median($orders->total),
], $q->groupBy($users->name)->orderBy($users->name));
```
```json
[
  {"name":"Ann","orders":"1, 2, 4","median":50.0},
  {"name":"Bob","orders":"3","median":70.0}
]
```

## Subtotals

```php
$q = (new Rows())->from($orders);

$query = new SelectQuery([
    'status' => $orders->status,
    'all' => $q->grouping($orders->status),
    'total' => $q->sum($orders->total),
], $q->groupByRollup($orders->status)->orderBy($q->grouping($orders->status))->orderBy($orders->status));
```
```json
[
  {"status":"cancelled","all":0,"total":"20.00"},
  {"status":"new","all":0,"total":"70.00"},
  {"status":"paid","all":0,"total":"150.00"},
  {"status":null,"all":1,"total":"240.00"}
]
```

`grouping()` tells the NULL of a total from a NULL of a value. `groupByCube()` and `groupingSets()` are there too, in both databases.

## Windows

A window is of a query as well. It adds a value to each row and joins no rows together:

::: code-group

```php [Objects]
$q = (new Rows())->from($orders);
$own = $q->window()->partitionBy($orders->user_id)->orderBy($orders->id);

$query = new SelectQuery([
    'id' => $orders->id,
    'number' => $own->rowNumber(),
    'before' => $own->lag($orders->total),
    'so_far' => $own->sum($orders->total),
], $q->orderBy($orders->id));
```

```php [A string]
$query = Sql::select("
    SELECT id,
        ROW_NUMBER() OVER own AS number,
        LAG(total) OVER own AS before,
        SUM(total) OVER own AS so_far
    FROM {$orders}
    WINDOW own AS (PARTITION BY user_id ORDER BY id)
    ORDER BY id
");
```

:::

```json
[
  {"id":1,"number":1,"before":null,"so_far":"100.00"},
  {"id":2,"number":2,"before":"100.00","so_far":"150.00"},
  {"id":3,"number":1,"before":null,"so_far":"70.00"},
  {"id":4,"number":3,"before":"50.00","so_far":"170.00"}
]
```

Functions: `rowNumber`, `rank`, `denseRank`, `percentRank`, `cumeDist`, `ntile`, `lag`, `lead`, `firstValue`, `lastValue`, `nthValue`, `count`, `sum`, `avg`, `min`, `max`.

### The rows around

`rows(-1, 1)` is from the row before to the row after, `rows(null, 0)` from the first one. `range()` goes by the value, `groups()` by equal rows. An average with the neighbours:

```php
$w = $q->window()->orderBy($orders->id)->rows(-1, 1);
$query = new SelectQuery(['id' => $orders->id, 'smooth' => $w->avg($orders->total)->round(2)], $q);
```
```sql [PostgreSQL]
SELECT "t1"."id" AS "id", ROUND(CAST(AVG("t1"."total") OVER (ORDER BY "t1"."id" ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING) AS numeric), 2) AS "smooth"
FROM "orders" AS "t1"
ORDER BY "t1"."id"
```

`lastValue($x, ignoreNulls: true)` is the last value that is known.

### A condition on a window

In a condition of its own query a window does not exist yet. Ask it of the query from outside, and its value is carried up. The two largest orders of each user:

```php
$ranked = (new Rows())->from($orders);
$place = $ranked->window()->partitionBy($orders->user_id)->orderBy($orders->total, desc: true)->rowNumber();

$rows = (new Rows())->from($ranked)
    ->where($place->lessOrEquals(2))
    ->orderBy($orders->id);

$query = new SelectQuery(['id' => $orders->id, 'user' => $orders->user_id, 'place' => $place], $rows);
```
```sql [PostgreSQL]
SELECT "t1"."c1" AS "id", "t1"."c2" AS "user", "t1"."c3" AS "place"
FROM (SELECT "t2"."id" AS "c1", "t2"."user_id" AS "c2", ROW_NUMBER() OVER (PARTITION BY "t2"."user_id" ORDER BY "t2"."total" DESC) AS "c3" FROM "orders" AS "t2") AS "t1"
WHERE "t1"."c3" <= 2
ORDER BY "t1"."c1"
```
```json
[
  {"id":1,"user":1,"place":1},
  {"id":2,"user":1,"place":2},
  {"id":3,"user":2,"place":1}
]
```
