# Functions, procedures and triggers

What runs inside the database is written once, in PHP or in the language of the standard, and becomes PL/pgSQL in PostgreSQL and its own language in MySQL.

## A function

It is described as a table is: the parameters, what it returns, and the body if it is ours to create.

::: code-group

```php [Objects]
use EugeneErg\Preparer\Ddl\CreateFunction;
use EugeneErg\Preparer\Schema\Column;
use EugeneErg\Preparer\Schema\DbFunction;
use EugeneErg\Preparer\Sql;

$discount = new DbFunction('discount', [
    'price' => Column::decimal(10, 2),
    'percent' => Column::integer(),
], returns: Column::decimal(10, 2), body: fn ($args) => $args->price->minus($args->price->times($args->percent)->divide(100)));

$db->execute(new CreateFunction($discount));
```

```php [A string]
$create = Sql::statement('
    CREATE FUNCTION discount (price numeric(10, 2), percent integer) RETURNS numeric(10, 2)
    RETURN price - price * percent / 100
');
```

:::

It is called as an object, and gives a value of its type:

::: code-group

```php [Objects]
use EugeneErg\Preparer\Query\SelectQuery;
use EugeneErg\Preparer\Source\Rows;

$query = new SelectQuery(['name' => $products->name, 'price' => $discount($products->price, 10)], (new Rows())->from($products)->orderBy($products->id));
```

```php [A string]
$query = Sql::select("SELECT name, {$discount}(price, 10) AS price FROM {$products} ORDER BY id");
```

:::

```json
[
  {"name":"Tea","price":"4.05"},
  {"name":"Coffee","price":"8.10"},
  {"name":"Cup","price":"10.80"}
]
```

A function that is there already, of an extension for example, is described without a body.

## Steps

A body with a second parameter, `$body`, is a program: variables, conditions, loops.

```php
$factorial = new DbFunction('factorial_of', ['n' => Column::integer()], returns: Column::bigInt(), body: function ($args, $body) {
    $r = $body->variable(Column::bigInt(), 1);

    $body->while($args->n->greater(1), function () use ($args, $body, $r) {
        $body->set($r, $r->times($args->n));
        $body->set($args->n, $args->n->minus(1));
    });

    $body->return($r);
});
$db->execute(new CreateFunction($factorial));

$query = new SelectQuery(['x' => $factorial(5)], (new Rows(limit: 1))->from($users));
```
```json
[
  {"x":120}
]
```

PHP runs once, when the function is created: what stands in `while()` is written into the database. `$body->if()`, `forEach($query, …)`, `execute($insert)`, `fail('…')`.

## A procedure

It is an action: called by itself, and may give back several values.

```php
use EugeneErg\Preparer\Ddl\CreateProcedure;
use EugeneErg\Preparer\Schema\DbProcedure;

$take = new DbProcedure('take_from_stock',
    in: ['product' => Column::integer(), 'amount' => Column::integer()],
    out: ['rest' => Column::integer()],
    body: function ($args, $body) use ($products) {
        $body->execute((new Rows())->from($products)
            ->where($products->id->equals($args->product))
            ->update($products, ['stock' => $products->stock->minus($args->amount)]));

        $body->set($args->rest, new SelectQuery(['stock' => $products->stock], (new Rows())->from($products)
            ->where($products->id->equals($args->product))));

        $body->if($args->rest->less(0), fn () => $body->fail('Not enough in stock'));
    },
);
$db->execute(new CreateProcedure($take));

echo json_encode($db->fetchOne($take(1, 30)));
```
```text
{"rest":70}
```

```php
$db->fetchOne($take(3, 1));
```
```text
Not enough in stock
```

A failure undoes all that the procedure has done. In a string a call is `CALL {$take}(1, 30)`; inside another body it is `$left = $body->call($take($args->id, 1))`.

## A trigger

What the database does with every row that is changed. A log of prices:

```php
use EugeneErg\Preparer\Ddl\CreateTable;
use EugeneErg\Preparer\Ddl\CreateTrigger;
use EugeneErg\Preparer\Enum\Change;
use EugeneErg\Preparer\Source\Table;

$log = new Table('price_log', columns: [
    'product_id' => Column::integer(),
    'was' => Column::decimal(10, 2),
    'became' => Column::decimal(10, 2),
]);
$db->execute(new CreateTable($log));

$db->execute(new CreateTrigger('price', $products,
    body: fn ($new, $old, $body) => $body->execute((new Rows())->insert($log, [
        'product_id' => $new->id, 'was' => $old->price, 'became' => $new->price,
    ])),
    after: [Change::Update],
    when: fn ($new, $old) => $new->price->same($old->price)->not(),
));

$db->execute((new Rows())->from($products)->where($products->id->equals(1))->update($products, ['price' => 5]));

$query = new SelectQuery($log->all(), $log);
```
```json
[
  {"product_id":1,"was":"4.50","became":"5.00"}
]
```

In `before:` a trigger can correct the row, `$body->set($new->name, $new->name->trim())`, or forbid the change by `$body->fail('…')`.

### Once for a statement

A trigger above is run for each row. With `forStatement: true` it is run once, and the rows are tables: a thousand of them make one change of a sum, not a thousand. PostgreSQL's.

<!-- PostgreSQL only -->
```php
use EugeneErg\Preparer\Routine\TriggerBody;

$sums = new Table('price_sums', columns: ['rows' => Column::integer(), 'became' => Column::decimal(10, 2)]);
$db->execute(new CreateTable($sums));

$db->execute(new CreateTrigger('sums', $products, after: [Change::Update], forStatement: true,
    body: function (Table $new, Table $old, TriggerBody $body) use ($sums) {
        $q = new Rows();
        $rows = $q->correlate($new);
        $body->execute($q->insert($sums, ['rows' => $rows->count(), 'became' => $rows->sum($new->price)]));
    },
));
$db->execute((new Rows())->from($products)->update($products, ['price' => 2]));

$query = new SelectQuery($sums->all(), $sums);
```
```json
[
  {"rows":3,"became":"6.00"}
]
```

In a string: `CREATE TRIGGER … AFTER UPDATE ON products REFERENCING NEW TABLE AS n FOR EACH STATEMENT …`.

## Variables of the connection

What every query of the connection, and every function it calls, can read: who works now, which tenant.

```php
use EugeneErg\Preparer\Schema\SessionVariable;

$current = new SessionVariable('app.user_id', Column::integer());
$db->execute($current->set(1));

$query = new SelectQuery(['id' => $orders->id], (new Rows())->from($orders)->where($orders->user_id->equals($current()))->orderBy($orders->id));
```
```json
[
  {"id":1},
  {"id":2},
  {"id":4}
]
```

If connections are kept between requests, set it at the start of each one.

More: [routines.md](https://github.com/EugeneErg/Preparer/blob/master/docs/routines.md), [triggers.md](https://github.com/EugeneErg/Preparer/blob/master/docs/triggers.md) (in Russian).
