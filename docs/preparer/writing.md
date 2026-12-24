# Changing rows

## Insert

::: code-group

```php [Objects]
use EugeneErg\Preparer\Query\InsertQuery;
use EugeneErg\Preparer\Sql;

$insert = (new InsertQuery($users))->set(['name' => 'Kim', 'email' => 'kim@example.com']);
```

```php [A string]
$insert = Sql::insert("INSERT INTO {$users} (name, email) VALUES (:name, :email)", ['name' => 'Kim', 'email' => 'kim@example.com']);
```

:::

```php
echo $db->execute($insert);     // how many rows
```
```text
1
```

A column that is NOT NULL and has no default has to be given. A value of a wrong kind, or a column that is not there, is an error of PHP.

Several rows at once are [an array as a source](./combining#rows-of-php):

```php
use EugeneErg\Preparer\Source\Values;

$db->execute(new InsertQuery($products, new Values(
    ['name' => 'Milk', 'category' => 'drinks', 'price' => '1.20'],
    ['name' => 'Plate', 'category' => 'dishes', 'price' => '7.00'],
)));
```

And what a query gives: `new InsertQuery($archive, new SelectQuery([…], $old))`.

## Insert or update

```php
$insert = (new InsertQuery($products))->set(['id' => 1, 'name' => 'Tea', 'category' => 'drinks', 'price' => '4.80', 'stock' => 20]);

$insert->onConflictUpdate(['id'], [
    'price' => $insert->excluded($products->price),                          // the new one
    'stock' => $products->stock->plus($insert->excluded($products->stock)),  // the old and the new
]);
$db->execute($insert);
```

`$products->stock` is the row that is there, `excluded()` the one that did not get in. `onConflictDoNothing('id')` leaves it as it was. A string says it as PostgreSQL does, `ON CONFLICT (id) DO UPDATE SET …`; MySQL gets `ON DUPLICATE KEY UPDATE`.

## Update

::: code-group

```php [Objects]
use EugeneErg\Preparer\Query\UpdateQuery;

$update = (new UpdateQuery($products))
    ->set(['price' => $products->price->times(1.1)->round(2)])
    ->where($products->category->equals('drinks'));
```

```php [A string]
$update = Sql::update("UPDATE {$products} SET price = ROUND(price * 1.1, 2) WHERE category = 'drinks'");
```

:::

Values of other tables come by `correlate()`, as in [a query](./subqueries#values-of-related-rows):

```php
$update = new UpdateQuery($orders);
$update->correlate($items, $items->order_id->equals($orders->id));
$update->correlate($products, $products->id->equals($items->product_id));
```

## Delete

```php
use EugeneErg\Preparer\Query\DeleteQuery;

$db->execute((new DeleteQuery($orders))->where($orders->status->equals('cancelled')));
```

A large table is cleaned by portions, each a short transaction:

```php
$portion = (new DeleteQuery($items, limit: 1000))->where($items->quantity->greater(100))->orderBy($items->order_id);

while ($db->execute($portion) > 0) {
}
```

`LIMIT` of `DELETE` and `UPDATE` is MySQL's; in PostgreSQL it works the same.

## Show, then change

The same `Rows` are given to a `SELECT` and to a change:

```php
use EugeneErg\Preparer\Query\SelectQuery;
use EugeneErg\Preparer\Source\Rows;

$old = (new Rows())->from($orders)->where($orders->created_at->less(new DateTimeImmutable('2026-04-02')));

$db->fetchAll(new SelectQuery(['id' => $orders->id], $old));                 // to look at
$db->execute((new UpdateQuery($orders, $old))->set(['note' => 'to the archive']));    // to change
```

`new DeleteQuery($orders, $old)` deletes them. The short of both: `$old->update($orders, ['note' => '…'])`, `$old->delete($orders)`.

## What has changed: RETURNING

```php
$query = (new UpdateQuery($products))
    ->set(['stock' => $products->stock->plus(5)])
    ->where($products->id->equals(3))
    ->returning(['id' => $products->id, 'stock' => $products->stock]);

echo json_encode($db->fetchAll($query));
```
```text
[{"id":3,"stock":5}]
```

`INSERT` and `UPDATE` give the new values, `DELETE` what was there. MySQL has no `RETURNING`: there the rows are found, locked, changed and read, all in one transaction. The table needs a key for that.

## Move rows

One statement deletes, the other inserts what was deleted, and there is no moment between them:

```php
use EugeneErg\Preparer\Ddl\CreateTable;
use EugeneErg\Preparer\Schema\Column;
use EugeneErg\Preparer\Source\Table;

$archive = new Table('order_archive', columns: ['id' => Column::integer()->primaryKey(), 'total' => Column::decimal(10, 2)]);
$db->execute(new CreateTable($archive));

$db->execute((new DeleteQuery($items))->where($items->order_id->equals(3)));

$moved = (new DeleteQuery($orders))->where($orders->id->equals(3))
    ->returning(['id' => $orders->id, 'total' => $orders->total])
    ->rows();

echo $db->execute((new InsertQuery($archive, $moved))->set(['id' => $moved->id, 'total' => $moved->total]));
```
```text
1
```

## Merge

One table is brought in line with another: what is in both is updated or deleted, what is only in the second is inserted.

::: code-group

```php [Objects]
use EugeneErg\Preparer\Query\MergeQuery;

$delivery = new Values(['name' => 'Tea', 'amount' => 30], ['name' => 'Sugar', 'amount' => 10]);

$merge = (new MergeQuery($products, $delivery, $delivery->getString('name')->equals($products->name)))
    ->whenMatchedUpdate(['stock' => $products->stock->plus($delivery->getInteger('amount'))])
    ->whenNotMatchedInsert([
        'name' => $delivery->getString('name'),
        'category' => 'other',
        'price' => 0,
        'stock' => $delivery->getInteger('amount'),
    ]);
```

```php [A string]
$merge = Sql::statement("
    MERGE INTO {$products} p
    USING (VALUES ('Tea', 30), ('Sugar', 10)) AS d (name, amount) ON d.name = p.name
    WHEN MATCHED THEN UPDATE SET stock = p.stock + d.amount
    WHEN NOT MATCHED THEN INSERT (name, category, price, stock) VALUES (d.name, 'other', 0, d.amount)
");
```

:::

```php
echo $db->execute($merge);
```
```text
2
```

MySQL has no `MERGE`; it is made of several queries of one transaction there. For "insert or update" by a key [`onConflictUpdate()`](#insert-or-update) is shorter.
