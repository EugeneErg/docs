<?php
// The tables of docs/preparer/tables.md, created, and their rows: what the examples of the guide run over.
use EugeneErg\Preparer\Ddl\CreateTable;
use EugeneErg\Preparer\Query\InsertQuery;
use EugeneErg\Preparer\Source\Values;

foreach ([$users, $products, $orders, $items] as $table) {
    $db->execute(new CreateTable($table));
}

$at = static fn (string $date): DateTimeImmutable => new DateTimeImmutable($date);

$db->execute(new InsertQuery($users, new Values(
    ['name' => 'Ann', 'email' => 'ann@example.com', 'active' => true, 'created_at' => $at('2026-01-05 10:00')],
    ['name' => 'Bob', 'email' => 'bob@example.com', 'active' => true, 'created_at' => $at('2026-02-10 12:30')],
    ['name' => 'Eve', 'email' => 'eve@example.com', 'active' => false, 'created_at' => $at('2026-03-15 09:15')],
)));

$db->execute(new InsertQuery($products, new Values(
    ['name' => 'Tea', 'category' => 'drinks', 'price' => '4.50', 'stock' => 100],
    ['name' => 'Coffee', 'category' => 'drinks', 'price' => '9.00', 'stock' => 40],
    ['name' => 'Cup', 'category' => 'dishes', 'price' => '12.00', 'stock' => 0],
)));

$db->execute(new InsertQuery($orders, new Values(
    ['user_id' => 1, 'status' => 'paid', 'total' => '100.00', 'created_at' => $at('2026-04-01 10:00')],
    ['user_id' => 1, 'status' => 'paid', 'total' => '50.00', 'created_at' => $at('2026-04-03 11:00')],
    ['user_id' => 2, 'status' => 'new', 'total' => '70.00', 'created_at' => $at('2026-04-03 15:30')],
    ['user_id' => 1, 'status' => 'cancelled', 'total' => '20.00', 'created_at' => $at('2026-05-02 08:45')],
)));

$db->execute(new InsertQuery($items, new Values(
    ['order_id' => 1, 'product_id' => 1, 'quantity' => 10],
    ['order_id' => 1, 'product_id' => 2, 'quantity' => 5],
    ['order_id' => 2, 'product_id' => 2, 'quantity' => 1],
    ['order_id' => 3, 'product_id' => 3, 'quantity' => 2],
)));

unset($at, $table);
