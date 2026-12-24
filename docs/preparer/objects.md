# Rows as objects

`fetchAll()` gives arrays. With a mapper it gives objects of your class:

```bash
composer require eugeneerg/preparer-assert
```

```php
use EugeneErg\Assert\Attributes as A;
use EugeneErg\Preparer\Query\SelectQuery;
use EugeneErg\Preparer\Source\Rows;
use EugeneErg\PreparerAssert\AssertRowMapper;
use EugeneErg\PreparerPdo\Connection;

final readonly class Customer
{
    public function __construct(
        public int $id,
        #[A\Length(min: 1)] public string $name,
        #[A\From('created_at')] public DateTimeImmutable $since,
        public int $orders,
    ) {
    }
}
```

<!-- not run -->
```php
$db = new Connection($pdo, mapper: new AssertRowMapper());
```

```php
$q = (new Rows())->from($users);
$own = $q->correlate($orders, $orders->user_id->equals($users->id));

$customers = new SelectQuery([
    'id' => $users->id, 'name' => $users->name, 'created_at' => $users->created_at, 'orders' => $own->count(),
], $q->orderBy($users->id));

$first = $db->fetchAll($customers, class: Customer::class)[0];   // list<Customer>

echo $first->name, ', since ', $first->since->format('Y'), ', orders: ', $first->orders;
```
```text
Ann, since 2026, orders: 3
```

[`preparer-assert`](/preparer/packages/preparer-assert) builds them with [Assert](/assert/): the names are the names of the list, the attributes are checked, and a row that does not fit the class is a violation with its place. It takes PHP 8.3.

`cursor()`, `chunks()` and `fetchOne()` take `class:` as well.

## A mapper of yours

`RowMapper` is one method, `map(array $row, string $class): object`:

```php
use EugeneErg\PreparerPdo\RowMapper;

final class Simple implements RowMapper
{
    public function map(array $row, string $class): object
    {
        return new $class(...$row);
    }
}
```

This is no ORM: nothing is loaded later, and an object is not saved back. A query says what it reads, a class says what it is made of.
