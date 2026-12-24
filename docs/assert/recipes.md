# Recipes

## An order with lines

```php
$order = Assert::key('lines')->isArray()->count()->greaterThan(0)->each(Assert::all(
    Assert::key('sku')->isString(),
    Assert::key('qty')->between(1, Assert::parent(2, 'maxQty')),
));

$order->violations(['maxQty' => 10, 'lines' => [['sku' => 'A', 'qty' => 2], ['sku' => 5, 'qty' => 11]]]);
// lines[1].sku must be of type string, int given
// lines[1].qty must be greater than or equal to 1 and less than or equal to maxQty
```

## A request body

Only known fields, each with its format:

```php
$createUser = Assert::all(
    Assert::keys(Assert::value(), required: ['email', 'password'], optional: ['name', 'birthday']),
    Assert::key('email')->isString()->email(),
    Assert::key('password')->isString()->length()->between(8, 64),
    Assert::key('name')->optional()->isString()->length()->between(1, 100),
    Assert::key('birthday')->optional()->isString()->dateFormat('Y-m-d'),
);
```

## A date range

Dates compare with dates:

```php
$period = Assert::all(
    Assert::instanceOf(Assert::ref('from'), DateTimeInterface::class),
    Assert::instanceOf(Assert::ref('to'), DateTimeInterface::class),
    Assert::lessThanOrEqual(Assert::ref('from'), Assert::ref('to')),
);
// from must be less than or equal to to
```

## A status from a list

```php
Assert::key('status')->in(['draft', 'published']);
// status must be one of ["draft", "published"]
```

With a backed enum, check the value against its cases: `Assert::in(Assert::ref('status'), array_column(Status::cases(), 'value'))`.

## A field needed only sometimes

An address is needed for a courier and means nothing for a pickup. Give each way a class of its own, and the type of the property is their union:

```php
use EugeneErg\Assert\Attributes as A;

final readonly class Courier
{
    public function __construct(
        #[A\Equal('courier')] public string $type,
        public string $address,
    ) {}
}

final readonly class Pickup
{
    public function __construct(#[A\Equal('pickup')] public string $type) {}
}

final readonly class CreateOrder
{
    public function __construct(public string $id, public Courier|Pickup $delivery) {}
}

Assert::hydrate(CreateOrder::class, ['id' => '7', 'delivery' => ['type' => 'pickup']]);    // $delivery is a Pickup
Assert::hydrate(CreateOrder::class, ['id' => '7', 'delivery' => ['type' => 'courier']]);
// delivery.address must exist or delivery.type must be identical to "pickup"
```

The address is never `null` where it is needed, so the code after it has nothing to check. In the OpenAPI document it is a choice of two schemas.

When the fields lie in the order itself, `{"id": "7", "delivery": "courier", "address": "..."}`, a method with [`#[FromData]`](./classes#one-value-as-an-object) chooses the class of the whole:

```php
abstract readonly class CreateOrder
{
    /** @param array<string, mixed> $data */
    #[A\FromData(refuses: UnhandledMatchError::class)]
    public static function of(array $data): self
    {
        return Assert::hydrate(match ($data['delivery'] ?? null) {
            'courier' => CourierOrder::class,
            'pickup' => PickupOrder::class,
        }, $data);
    }
}

final readonly class CourierOrder extends CreateOrder
{
    public function __construct(public string $id, public string $address) {}
}

final readonly class PickupOrder extends CreateOrder
{
    public function __construct(public string $id) {}
}

Assert::hydrate(CreateOrder::class, ['id' => '7', 'delivery' => 'courier']);
// address must exist
```

For rules that make no object there is [`when`](./conditions#when).

## A partial update

In a PATCH, every field is optional, but a field that is sent must be valid:

```php
$patch = Assert::all(
    Assert::key('name')->optional()->isString()->length()->between(1, 100),
    Assert::key('email')->optional()->isString()->regex('/^[^@\s]+@[^@\s]+$/'),
);
```

## At least one admin

```php
Assert::key('roles')->some(Assert::that(Assert::value())->equal('admin'));
```

## Arguments of a function

With [assert-guard](./guards), in one line, and with the name in the message:

```php
function transfer(int $amount, int $balance): void
{
    Guard::between($amount, 1, $balance, 'amount');
    // ...
}
```

Without it: rules work on literals too, so they also serve as guard clauses.

```php
function transfer(int $amount, int $balance): void
{
    Assert::between($amount, 1, $balance)->assert();
    // ...
}
```

## Reusing rules

Rules are immutable, so build them once:

```php
final class Rules
{
    public static function money(Ref $field): Rule
    {
        return Assert::all(Assert::isInt($field), Assert::greaterThanOrEqual($field, 0));
    }
}

Assert::each(Assert::ref('prices'), Rules::money(Assert::value()));
```
