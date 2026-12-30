# Running

[`eugeneerg/preparer-pdo`](/preparer/packages/preparer-pdo) runs queries on PDO.

<!-- not run -->
```php
use EugeneErg\PreparerPdo\Connection;

$db = new Connection($pdo);   // which database and which version is asked of the connection
```

| | |
|---|---|
| `$db->fetchAll($query)` | all the rows |
| `$db->fetchOne($query)` | the first one, or null |
| `$db->fetchValue($query)` | its first column |
| `$db->execute($change)` | how many rows are changed |

Values of a query, `:name`, are the second argument: a number, a text, a date, an enum, a list for `IN`. Rows come with the types of the columns, the same from both databases: `int`, `bool`, `DateTimeImmutable`, a decimal as a `string`, a column of [an enum](./values#enums-of-php) as its case.

## Transactions

```php
use EugeneErg\Preparer\Enum\IsolationLevel;
use EugeneErg\Preparer\Source\Rows;
use EugeneErg\PreparerPdo\Connection;

$db->transaction(function (Connection $db) use ($orders, $products) {
    $db->execute((new Rows())->from($orders)->where($orders->id->equals(3))->update($orders, ['status' => 'paid']));

    $db->transaction(fn (Connection $db) => $db->execute(
        (new Rows())->from($products)->where($products->id->equals(2))->update($products, ['stock' => $products->stock->minus(1)]),
    ));
}, IsolationLevel::Serializable, attempts: 3);
```

It is committed when the function returns and rolled back when it throws. One inside another is a savepoint: its failure takes back its own changes only. After a deadlock the whole is run again, up to `attempts` times.

MySQL commits an open transaction at any DDL. Here it is refused instead, and `$db->isTransactional($statement)` tells it beforehand.

## Many rows

`fetchAll()` holds all of them in memory. There are two ways not to:

```php
use EugeneErg\Preparer\Query\SelectQuery;

$all = new SelectQuery(['id' => $orders->id, 'total' => $orders->total], $orders);

foreach ($db->cursor($all) as $row) {
    // the rows as they were when the reading began; the connection is busy until the end
}

foreach ($db->chunks($all, by: $orders->id, size: 1000) as $row) {
    // portions by a key, each as it is when read; the connection is free between them
}
```

## Compile once

The text of a query depends on the query only, not on the values. Compile it once and give them later:

```php
use EugeneErg\Preparer\Sql;

$compiled = $db->compile(Sql::select("SELECT id FROM {$orders} WHERE user_id = :user ORDER BY id"));

echo $compiled->sql, "\n";
echo json_encode($db->fetchAll($compiled, ['user' => 1]));
```

`$compiled->printable()` is the same text with the values in it, for a log or a console.

## Why a query is slow

The database tells how it is going to do a query: which index it takes, how many rows it reads.

```php
$slow = Sql::select("SELECT id FROM $orders WHERE user_id = 1");

$plan = $db->explain($slow);                   // the query is not run
$plan = $db->explain($slow, analyze: true);    // run it and say the time
```

The answer is a text in the words of the database: `Seq Scan` in PostgreSQL and `Table scan` in MySQL mean that it goes over the whole table. **With `analyze` a change is made**, in PostgreSQL; MySQL analyzes a SELECT only. In a string it is `EXPLAIN [ANALYZE] SELECT …`.

After a big load the database does not know of the new rows yet and may choose wrong. Tell it to look:

```php
use EugeneErg\Preparer\Ddl\AnalyzeTable;

$db->execute(new AnalyzeTable($orders));   // ANALYZE orders
```

## One at a time

A report is made for a minute, and two have asked for it at once. A lock of a name lets one in:

```php
use EugeneErg\Preparer\Schema\NamedLock;

$report = new NamedLock('report');

echo $db->withLock($report, fn (Connection $db) => 'made', wait: 5);
```
```text
made
```

Not free in 5 seconds — `LockNotTaken`; `wait: 0` does not wait, and without `wait` it waits as long as it takes. The lock is given back after the work, after a failure too, and by itself when the connection is lost. A transaction goes inside of it, not around: given back before `COMMIT`, it would let the next one in too early.

To keep others from writing into a table till the end of a transaction:

```php
use EugeneErg\Preparer\Query\LockTable;

$db->transaction(function (Connection $db) use ($orders) {
    $db->execute(new LockTable($orders));   // LOCK TABLE orders IN EXCLUSIVE MODE: others read only
    // …
});
```

Take it first in the transaction: what was read before it may be old. MySQL does it by locking each row, which is long on millions of them.

## Messages between connections

A worker is woken at once instead of asking a table every second. PostgreSQL's.

<!-- PostgreSQL only -->
```php
use EugeneErg\Preparer\Query\Notify;

$messages = $db->listen('orders.new', wait: 0.1);   // listens from here on
$db->execute(new Notify('orders.new', '5'));        // in life — another process

foreach ($messages as $message) {
    echo $message->text;
}
```
```text
5
```

The loop is over after so many quiet seconds; without `wait` it goes on. A message comes after `COMMIT`, and one that no one listens to is lost: keep the orders in a table, and only wake the worker by a message. A trigger can send it too: `$body->notify('orders.new', $new->number)`.

## Errors

| | When |
|---|---|
| `SyntaxException` | a string is not understood; line and column |
| `PlacementException` | a query cannot be built without guessing, or a database cannot do it; the code says what |
| `QueryException` | the database refused: the query, its values and `sqlState()` |

The first two come before the database is asked. `E15` is "this database cannot do it, and nothing else means the same".

## Another driver

The library itself gives plans: which queries, one after another, and what they need of a transaction. A runner sends them. `preparer-pdo` is one; yours for another driver or a framework is some hundred lines: [plan.md](https://github.com/EugeneErg/Preparer/blob/master/docs/plan.md) (in Russian).
