# Classes and objects

A class can carry its own rules: attributes on its public properties. `Assert::attributes()` checks data against them, and `Assert::hydrate()` checks and then builds the object.

```php
use EugeneErg\Assert\Attributes as A;

final readonly class Order
{
    /** @param list<Line> $lines */
    public function __construct(
        #[A\Uuid]
        public string $id,
        #[A\Email]
        public string $email,
        #[A\Count(min: 1)]
        #[A\Each(Line::class)]
        public array $lines,
        public Status $status = Status::New,
        public ?DateTimeImmutable $deliverAt = null,
    ) {}
}

Assert::attributes(Order::class)->violations($request->toArray());
$order = Assert::hydrate(Order::class, $request->toArray());   // Order, or ValidationException
```

## What the types say

The type of a property is a rule of its own, before its attributes:

- a key that may be missing has a default or is nullable; the rest must exist, and a missing one is reported as `exists`;
- `int`, `string`, `bool`, `array` are checked strictly; `float` takes an int too, as PHP does;
- a class of yours is checked by its own attributes (data as an array, or an object of it); a class inside itself works;
- an enum takes its case, or one of its values; an enum with no values, the name of a case;
- a date (`DateTimeImmutable`, `DateTimeInterface`) takes an object, or a string of JSON Schema's `date-time` or `date`; with `#[Date]`, `#[DateTime]` or `#[DateFormat('d.m.Y')]` the attribute tells its format;
- a collection of [eugeneerg/collections](/collections/) is checked by the types it declares: each element, and each key of a map;
- a class of PHP other than a date (`SplFileInfo`, an uploaded file), an interface or an abstract class takes only an object of it: nothing is built of an array;
- a union with a class is not checked by its type.

## Attributes

One attribute per rule, named as the rule: `#[A\Length(1, 36)]`, `#[A\Regex('/^[A-Z]+$/')]`, `#[A\Between(1, 100)]`, `#[A\In(['a', 'b'])]`, `#[A\Email]`, `#[A\ByteLength(max: 64)]`, `#[A\MimeType('image/*')]` and the [rest](./rules). Three are about structure:

```php
#[A\Each(Line::class)]                          // each element is a Line
#[A\Each(new A\Type('string'), new A\Length(max: 20))]   // each element by rules
#[A\LessThanOrEqual(new A\Field('maxQty'))]      // compared with another property
```

`A\Field` refers to a sibling property; a default of a property counts when the key is missing.

## Keys other than the names

The data may name a property otherwise: `#[From]` on the property, or `#[Keys]` on the class for all of them.

```php
#[A\Keys(A\KeyCase::Snake)]            // $firstName from "first_name"; Kebab and Pascal too
final readonly class Customer
{
    public function __construct(
        public string $firstName,
        #[A\From('mail')]                // its own key wins
        #[A\Email]
        public string $emailAddress,
    ) {}
}
```

The checks and their messages use the key (`mail must be an email address`), `A\Field('firstName')` reads it, `hydrate()` takes it and `extract()` writes it. A parameter of the constructor that is no property takes `#[From]` too.

## Keys of no property

By default they are let by: a class also reads the answers of an API, which may add fields any day. For data your own clients send, refuse them, or a typo in an optional key passes unseen:

```php
#[A\Keys(extra: false)]                // with a case: #[A\Keys(A\KeyCase::Snake, extra: false)]
final readonly class CreateOrder
{
    public function __construct(
        public string $id,
        public ?string $priority = null,
    ) {}
}

Assert::hydrate(CreateOrder::class, ['id' => 'a', 'prioritty' => 'high']);
// ValidationException: prioritty must not exist
```

Each class tells it for itself, a class inside too. An object given instead of an array is not checked for it. In a request it is about the keys of the body: parameters of the query, headers and cookies are never refused. In the OpenAPI document it is `additionalProperties: false`.

## One value as an object

A price comes as `"12.50 EUR"`, an identifier as a string of a UUID. `#[FromData]` on a static method of the class says how the object is made of the value, `#[ToData]` how it is written back:

```php
final readonly class Money
{
    private function __construct(public int $cents, public string $currency) {}

    #[A\FromData(refuses: UnknownCurrency::class)]
    public static function parse(#[A\Regex('/^\d+\.\d\d [A-Z]{3}$/')] string $text): self { /* ... */ }

    #[A\ToData]
    public function text(): string { /* ... */ }
}
```

For a class that is not yours, name the method on the property:

```php
final readonly class Book
{
    public function __construct(
        public Money $price,
        #[A\FromData(Uuid::class, 'fromString'), A\ToData('toString')]
        public UuidInterface $id,
        #[A\Each(Money::class)]
        public array $discounts = [],
    ) {}
}
```

- The type and the attributes of the parameter are the rules of the value. The method takes one value; its other parameters need defaults.
- An array goes to the constructor when it is public, any other value to the method. With a private constructor or an abstract class the method takes arrays too, so it can choose the class by what is in the data.
- On a property the attribute wins over that of the class, and the other attributes there are about the value in the data. Elements take it as `#[A\Each(new A\FromData(Uuid::class, 'fromString'))]`.
- The exceptions named in `refuses` are a violation, `price must be valid`; any other is a mistake of the code and passes through. The method is then called while the data are checked, once for each value, so it has to change nothing.
- A method with `refuses` may check what is inside the value itself, as one that chooses a class and calls `hydrate()` does: what is wrong there is told at its place in all the data, `order.address must exist`. An example is [A field needed only sometimes](./recipes#a-field-needed-only-sometimes).
- `null` is never given to the method: where it may stand, it stays `null`.
- `extract()` of such an object with no `#[ToData]` is a `LogicException`, unless the method takes an array: the data could not be read back.

## Building the object

`Assert::hydrate(Order::class, $data, $message = null)` checks first and throws what [`assert()`](./violations#the-exception) throws, so the object is built only from data that passed:

- the constructor takes the keys by name, and nothing is set after it. A public property it does not take is its own to fill: it need not be in the data, and stays as the constructor made it when it is, so `admin: true` in a request makes nobody an admin;
- an array becomes the class of its property; of a union of classes, the class whose attributes it passes;
- a value becomes the case of a backed enum, a string a date (in the format of `#[DateFormat]`);
- an array of a collection becomes the collection, its elements built too;
- the elements of `#[Each(Line::class)]` become `Line`, in arrays of arrays too; those of an enum its cases, those of a date dates. `list<Line>` in the PHPDoc is not read: [PHPStan reports](./phpstan#elements-only-the-phpdoc-names) a list where only it names the class;
- an object of the class is returned as it is.

A property the constructor leaves with no value is a `LogicException`, and so are data for a class with no constructor: the mistake is in the class, not in the data. `Assert::attributes()` alone checks an array for such a class all the same.

## Back to the data

`Assert::extract($object)` gives the data `hydrate()` takes back: the public properties at their keys, the objects inside as their data, a case as its value (or its name), a date in the format of its attribute (`#[Date]` as `2026-12-12`, `#[DateFormat]` in its own, RFC 3339 by default), a collection as an array, a file as it is. Nothing is checked: the object is built already.

```php
return new JsonResponse(Assert::extract($order));
```

One class then describes a request and a response, and [eugene-erg/assert-open-api](/assert/packages/open-api) makes its schema with the same keys.

## Rules from the documentation

[eugene-erg/assert-open-api](/assert/packages/open-api) writes these classes from an OpenAPI document: one class per schema, with the attributes that check it, and what an attribute cannot say listed in its comment. Keys such as `user_name` become camelCase properties with `#[Keys]` or `#[From]`, so the data keeps its keys.

```php
foreach ((new DtoPrinter())->print($openapi->components->schemas->items, 'App\Dto') as $class => $code) {
    file_put_contents("src/Dto/{$class}.php", $code);
}
```

It goes the other way too: the classes become schemas of the document.
