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

Values of a query, `:name`, are the second argument. Rows come with the types of the columns, the same from both databases: `int`, `bool`, `DateTimeImmutable`, a decimal as a `string`.

## Transactions

```php
use EugeneErg\Preparer\Enum\IsolationLevel;
use EugeneErg\Preparer\Query\UpdateQuery;
use EugeneErg\PreparerPdo\Connection;

$db->transaction(function (Connection $db) use ($orders, $products) {
    $db->execute((new UpdateQuery($orders))->set(['status' => 'paid'])->where($orders->id->equals(3)));

    $db->transaction(fn (Connection $db) => $db->execute(
        (new UpdateQuery($products))->set(['stock' => $products->stock->minus(1)])->where($products->id->equals(2)),
    ));
}, IsolationLevel::Serializable, attempts: 3);
```

It is committed when the function returns and rolled back when it throws. One inside another is a savepoint: its failure takes back its own changes only. After a deadlock the whole is run again, up to `attempts` times.

MySQL commits an open transaction at any DDL. Here it is refused instead, and `$db->isTransactional($statement)` tells it beforehand.

## Many rows

`fetchAll()` holds all of them in memory. There are two ways not to:

```php
use EugeneErg\Preparer\Query\SelectQuery;
use EugeneErg\Preparer\Source\Rows;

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

## Errors

| | When |
|---|---|
| `SyntaxException` | a string is not understood; line and column |
| `PlacementException` | a query cannot be built without guessing, or a database cannot do it; the code says what |
| `QueryException` | the database refused: the query, its values and `sqlState()` |

The first two come before the database is asked. `E15` is "this database cannot do it, and nothing else means the same".

## Another driver

The library itself gives plans: which queries, one after another, and what they need of a transaction. A runner sends them. `preparer-pdo` is one; yours for another driver or a framework is some hundred lines: [plan.md](https://github.com/EugeneErg/Preparer/blob/master/docs/plan.md) (in Russian).
