# Changing rows

## Insert

::: code-group

```php [Objects]
use EugeneErg\Preparer\Source\Rows;
use EugeneErg\Preparer\Sql;

$insert = (new Rows())->insert($users, ['name' => 'Kim', 'email' => 'kim@example.com']);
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
use EugeneErg\Preparer\Query\InsertQuery;
use EugeneErg\Preparer\Source\Values;

$db->execute(new InsertQuery($products, new Values(
    ['name' => 'Milk', 'category' => 'drinks', 'price' => '1.20'],
    ['name' => 'Plate', 'category' => 'dishes', 'price' => '7.00'],
)));
```

Rows of nothing, `new Rows()`, are one row. Of a query as many are inserted as it has, in its order: `$old->insert($archive, ['id' => $orders->id])`.

## Insert or update

```php
$upsert = (new Rows())
    ->insert($products, ['id' => 1, 'name' => 'Tea', 'category' => 'drinks', 'price' => '4.80', 'stock' => 20])
    ->onConflictUpdate(['id'], [
        'price' => $products->excluded()->price,                          // the new one
        'stock' => $products->stock->plus($products->excluded()->stock),  // the old and the new
    ]);
$db->execute($upsert);
```

`$products->stock` is the row that is there, `$products->excluded()` the one that did not get in. `onConflictDoNothing(['id'])` leaves it as it was. A string says it as PostgreSQL does, `ON CONFLICT (id) DO UPDATE SET …`; MySQL gets `ON DUPLICATE KEY UPDATE`.

The first list says by which unique key the row is found: columns or expressions.

```php
$insert = (new Rows())->insert($users, ['name' => 'Ann', 'email' => 'Ann@example.com']);

$byText = $insert->onConflictUpdate([$users->email->lower()], ['name' => 'Ann']);           // ON CONFLICT (LOWER(email))
$byActive = $insert->onConflictUpdate(['email'], ['name' => 'Ann'], among: $users->active);  // ON CONFLICT (email) WHERE active
```

- `among` is the condition of the index itself, when it is not of every row; MySQL has no such indexes.
- MySQL finds a row by any unique key. If it is another one, a new e-mail with the phone of somebody else, the query fails and changes nothing, as in PostgreSQL.

## Update

::: code-group

```php [Objects]
$update = (new Rows())->from($products)
    ->where($products->category->equals('drinks'))
    ->update($products, ['price' => $products->price->times(1.1)->round(2)]);
```

```php [A string]
$update = Sql::update("UPDATE {$products} SET price = ROUND(price * 1.1, 2) WHERE category = 'drinks'");
```

:::

`Rows` say which rows are changed, the array what is written. A column in it, `$products->price`, is what it was before the change, in whatever order the columns are written.

Values of other tables come by `correlate()`, as in [a query](./subqueries#values-of-related-rows):

```php
$rows = (new Rows())->from($orders);
$lines = $rows->correlate(
    (new Rows())->from($items)->from($products, $products->id->equals($items->product_id)),
    $items->order_id->equals($orders->id),
);
$update = $rows->update($orders, ['total' => $lines->sum($products->price->times($items->quantity))->coalesce(0)]);
```

## Delete

```php
$db->execute((new Rows())->from($orders)->where($orders->status->equals('cancelled'))->delete($orders));
```

A large table is cleaned by portions, each a short transaction:

```php
$portion = (new Rows(limit: 1000))->from($items)
    ->where($items->quantity->greater(100))
    ->orderBy($items->order_id)
    ->delete($items);

while ($db->execute($portion) > 0) {
}
```

`LIMIT` of `DELETE` and `UPDATE` is MySQL's; in PostgreSQL it works the same.

## Show, then change

The same `Rows` are given to a `SELECT` and to a change:

```php
$old = (new Rows())->from($orders)->where($orders->created_at->less(new DateTimeImmutable('2026-04-02')));

$db->fetchAll($old->select(['id' => $orders->id]));                 // to look at
$db->execute($old->update($orders, ['note' => 'to the archive']));  // to change
```

`$old->delete($orders)` deletes them.

In full each is a query with a list and the rows it is of: `new SelectQuery([…], $old)`, `new InsertQuery($archive, new SelectQuery([…], $old))`, `new UpdateQuery($orders, new SelectQuery([…], $old))`, `new DeleteQuery($orders, $old)`.

## What has changed: RETURNING

A change is rows too, those it has changed. They are read as any others, by the columns of the table:

```php
$more = (new Rows())->from($products)
    ->where($products->id->equals(3))
    ->update($products, ['stock' => $products->stock->plus(5)]);

$query = $more->select(['id' => $products->id, 'stock' => $products->stock]);

echo json_encode($db->fetchAll($query));
```
```text
[{"id":3,"stock":5}]
```

`INSERT` and `UPDATE` give the new values, `DELETE` what was there. MySQL has no `RETURNING`: there the rows are found, locked, changed and read, all in one transaction. The table needs a key for that.

What the row was before is `old()` of the table:

```php
$more = (new Rows())->from($products)
    ->where($products->id->equals(3))
    ->update($products, ['stock' => $products->stock->plus(5)]);

$query = $more->select(['was' => $products->old()->stock, 'now' => $products->stock]);

echo json_encode($db->fetchAll($query));
```
```text
[{"was":10,"now":15}]
```

In a string it is `RETURNING old.stock AS was, stock AS now`. PostgreSQL has it from version 18; before it, and in MySQL, the rows are locked and read first. Of "insert or update" only PostgreSQL 18 tells it.

## One change after another

A change stands in `from()` as a table does. One statement deletes, the other inserts what was deleted, and there is no moment between them:

```php
use EugeneErg\Preparer\Ddl\CreateTable;
use EugeneErg\Preparer\Schema\Column;
use EugeneErg\Preparer\Source\Table;

$archive = new Table('order_archive', columns: ['id' => Column::integer()->primaryKey(), 'total' => Column::decimal(10, 2)]);
$db->execute(new CreateTable($archive));

$db->execute((new Rows())->from($items)->where($items->order_id->equals(3))->delete($items));

$gone = (new Rows())->from($orders)->where($orders->id->equals(3))->delete($orders);

echo $db->execute((new Rows())->from($gone)->insert($archive, ['id' => $orders->id, 'total' => $orders->total]));
```
```text
1
```

The number the database gives a row is taken the same way, for the rows that belong to it:

```php
$new = (new Rows())->insert($orders, ['user_id' => 1, 'status' => 'new', 'total' => 0, 'created_at' => new DateTimeImmutable('2026-04-05')]);
$goods = new Values(['product' => 1, 'quantity' => 2], ['product' => 2, 'quantity' => 1]);

echo $db->execute((new Rows())->from($new)->from($goods)->insert($items, [
    'order_id' => $orders->id,
    'product_id' => $goods->getInteger('product'),
    'quantity' => $goods->getInteger('quantity'),
]));
```
```text
2
```

PostgreSQL does it in one statement, `WITH … AS (INSERT … RETURNING id) INSERT …`, MySQL in a few of one transaction.

## Several tables at once

An order is paid, and its goods leave the stock. One statement does both:

::: code-group

```php [Objects]
$rows = (new Rows())->from($orders)
    ->from($items, $items->order_id->equals($orders->id))
    ->from($products, $products->id->equals($items->product_id))
    ->where($orders->status->equals('new'));

$paid = $rows
    ->update($orders, ['status' => 'paid'])
    ->update($products, ['stock' => $products->stock->minus($items->quantity)]);
```

```php [A string]
$paid = Sql::statement("
    UPDATE {$orders} o
    JOIN {$items} i ON i.order_id = o.id
    JOIN {$products} p ON p.id = i.product_id
    SET o.status = 'paid', p.stock = p.stock - i.quantity
    WHERE o.status = 'new'
");
```

:::

```php
echo $db->execute($paid);     // the rows of all the tables: an order and two products
```
```text
3
```

- Of each table its rows among `$rows` are changed, each once: an order of two goods is one order.
- Every value is what it was before the statement, in whatever order the tables are named.
- Two different values for one row are an error of the database, not one of them by chance. Several rows are summed by [`correlate()`](./subqueries#values-of-related-rows).

`$rows->delete($items, $orders)` deletes from both, `DELETE i, o FROM … JOIN …` in a string. In MySQL the tables need a key.

## Merge

One table is brought in line with another: what is in both is updated or deleted, what is only in the second is inserted.

::: code-group

```php [Objects]
$delivery = new Values(['name' => 'Tea', 'amount' => 30], ['name' => 'Sugar', 'amount' => 10]);

$merge = (new Rows())->from($delivery)
    ->merge($products, $delivery->getString('name')->equals($products->name))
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

The second argument says which rows are a pair. For each row the clauses are tried from the top, the first that fits is done, and no other; a condition is the last argument: `->whenMatchedDelete($delivery->getInteger('amount')->equals(0))`.

When the source is a full list, what it has not is deleted or changed, and the rows changed are read as of any change:

```php
$list = new Values(['name' => 'Tea', 'amount' => 7]);

$merge = (new Rows())->from($list)
    ->merge($products, $list->getString('name')->equals($products->name))
    ->whenMatchedUpdate(['stock' => $list->getInteger('amount')])
    ->whenNotMatchedBySourceUpdate(['stock' => 0], $products->category->equals('other'));

echo json_encode($db->fetchAll($merge->select(['name' => $products->name, 'stock' => $products->stock])));
```
```text
[{"name":"Tea","stock":7},{"name":"Sugar","stock":0}]
```

`whenNotMatchedBySourceDelete()` deletes them, `WHEN NOT MATCHED BY SOURCE THEN DELETE` in a string. With an empty source that is the whole table. A condition in the pairing does not save the others, they have no pair then; it goes into the clause: `->whenNotMatchedBySourceDelete($products->category->equals('other'))`.

MySQL has no `MERGE`; it is made of several queries of one transaction there. PostgreSQL has `MERGE` from version 15, rows without a pair in the source and the returned rows from 17. For "insert or update" by a key [`onConflictUpdate()`](#insert-or-update) is shorter.
