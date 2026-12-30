# Tables

A table is an object. Its columns are written once, and the description serves three times: it types the values of a query, it makes `CREATE TABLE`, and it tells the compiler what it may rely on, a key or a column without NULL.

<!-- the tables -->
```php
use EugeneErg\Preparer\Schema\Column;
use EugeneErg\Preparer\Source\Table;
use EugeneErg\Preparer\Sql;

$users = new Table('users', columns: [
    'id'         => Column::integer()->identity()->primaryKey(),
    'name'       => Column::varchar(100),
    'email'      => Column::varchar(255)->unique(),
    'active'     => Column::boolean()->default(true),
    'created_at' => Column::timestamp()->default(Sql::now()),
]);

$products = new Table('products', columns: [
    'id'       => Column::integer()->identity()->primaryKey(),
    'name'     => Column::varchar(100),
    'category' => Column::varchar(50),
    'price'    => Column::decimal(10, 2),
    'stock'    => Column::integer()->default(0),
]);

$orders = new Table('orders', columns: [
    'id'         => Column::integer()->identity()->primaryKey(),
    'user_id'    => Column::integer()->references($users->id),
    'status'     => Column::varchar(20)->default('new'),
    'total'      => Column::decimal(10, 2),
    'note'       => Column::text()->nullable(),
    'created_at' => Column::timestamp()->default(Sql::now()),
]);

$items = new Table('order_items', columns: [
    'order_id'   => Column::integer()->references($orders->id),
    'product_id' => Column::integer()->references($products->id),
    'quantity'   => Column::integer(),
]);
$items->primaryKey('order_id', 'product_id');
```

These are the tables of every example in this guide.

## Reading a column

`$users->email` is a value of the type of the column: a text has `lower()` and `like()`, a number has `plus()`, and neither has the other's. A column that is not there is an error in PHP, before any SQL:

```php
$users->emial;
```
```text
Table "users" has no column "emial".
```

A name with a word of PHP or another character in it is read as `$t->get…('group-id')`: `getInteger()`, `getNumeric()`, `getString()`, `getBoolean()`, `getDateTime()`, `getTime()`.

## Types

| Column | In PHP |
|---|---|
| `integer()`, `smallInt()`, `bigInt()`; `integer(unsigned: true)` | `int` |
| `decimal(10, 2)` | `string`: a float would round it |
| `real()`, `double()` | `float` |
| `varchar(100)`, `char(2)`, `text()`; `uuid()` | `string` |
| `boolean()` | `bool` |
| `date()`, `timestamp()`, `timestampTz()` | `DateTimeImmutable` |
| `time()` | `string`, `'10:30:00'`; in a query a [time of day](./functions#times-of-day) |
| `enum(['new', 'paid'])` | `string` |
| `json()` | `string`; in a query a value with [paths and parts](./values#json) |
| `array(Column::integer())` | `list<int>` |
| `months()`, `duration()`, `interval()` | `DateInterval` |
| `range(Column::date())`, `inet()`, `set(['a', 'b'])`, `point()`, `geometry('Point', 4326)`, `bytes()` | [types of their own](./values) |

Where one of the databases has no such type, the nearest is taken with a `CHECK`, and it means the same in a query: an address in MySQL, a `SET` in PostgreSQL. Strings tell case and accents apart in both databases, as PHP does; `->caseInsensitive()` is an option of the column.

**Columns are required by default.** A NULL is allowed by `->nullable()` only.

## Keys and checks

One of a single column stands at the column: `->primaryKey()`, `->unique()`, `->references($users->id, onDelete: ReferenceAction::Cascade)`. One of several columns, and a `CHECK`, at the table:

```php
$items->check($items->quantity->greater(0));
$products->unique(['name', 'category']);
```

Several rows may have NULL in a unique key: it equals nothing. `->unique(nullsEqual: true)`, of a column, a table or an index, takes a second one for a duplicate, `NULLS NOT DISTINCT`; PostgreSQL from version 15.

How the tables are created, changed and read from a database: [The schema](./schema).

## A computed column

The database counts it of the other columns of the row:

```php
$parcels = new Table('parcels', columns: [
    'width'  => Column::integer(),
    'height' => Column::integer(),
    'area'   => Column::integer()->generated(fn (Table $t) => $t->getInteger('width')->times($t->getInteger('height'))),
]);
```

Writing into it is an error of PHP.

## A table without a description

`new Table('logs')` is a name only. Its columns can be selected and compared; their values come typed by what the database says of the result. What needs a type asks for it at the column, in the same words:

```php
$logs = new Table('logs');

$logs->message;                                  // of an unknown type
$logs->getString('message')->lower();            // a text
$logs->column('at', Column::timestamp())->year();
```

## The same table twice

An object stands in a query of objects once. For the second time take a copy, it is a table of its own with the same columns:

```php
use EugeneErg\Preparer\Query\SelectQuery;
use EugeneErg\Preparer\Source\Rows;

$other = $users->copy();

$rows = (new Rows())
    ->from($users)
    ->from($other, $other->id->greater($users->id))
    ->orderBy($users->id)->orderBy($other->id);

$query = new SelectQuery(['one' => $users->name, 'other' => $other->name], $rows);
```
```json
[
  {"one":"Ann","other":"Bob"},
  {"one":"Ann","other":"Eve"},
  {"one":"Bob","other":"Eve"}
]
```
