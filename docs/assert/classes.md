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
- a backed enum takes its case or one of its values;
- a date (`DateTimeImmutable`, `DateTimeInterface`) takes an object, or a string of JSON Schema's `date-time` or `date`; with `#[Date]`, `#[DateTime]` or `#[DateFormat('d.m.Y')]` the attribute tells its format;
- a collection of [eugeneerg/collections](/collections/) is checked by the types it declares: each element, and each key of a map;
- a union with a class, or a class of PHP other than a date, is not checked by its type.

## Attributes

One attribute per rule, named as the rule: `#[A\Length(1, 36)]`, `#[A\Regex('/^[A-Z]+$/')]`, `#[A\Between(1, 100)]`, `#[A\In(['a', 'b'])]`, `#[A\Email]`, `#[A\ByteLength(max: 64)]` and the [rest](./rules). Three are about structure:

```php
#[A\Each(Line::class)]                          // each element is a Line
#[A\Each(new A\Type('string'), new A\Length(max: 20))]   // each element by rules
#[A\LessThanOrEqual(new A\Field('maxQty'))]      // compared with another property
```

`A\Field` refers to a sibling property; a default of a property counts when the key is missing.

## Building the object

`Assert::hydrate(Order::class, $data, $message = null)` checks first and throws what [`assert()`](./violations#the-exception) throws, so the object is built only from data that passed:

- the constructor takes the keys by name; a public property outside it is set after;
- an array becomes the class of its property; of a union of classes, the class whose attributes it passes;
- a value becomes the case of a backed enum, a string a date (in the format of `#[DateFormat]`);
- an array of a collection becomes the collection, its elements built too;
- the elements of `#[Each(Line::class)]` become `Line`, in arrays of arrays too;
- an object of the class is returned as it is.

## Rules from the documentation

[eugene-erg/assert-open-api](/assert/packages/open-api) writes these classes from an OpenAPI document: one class per schema, with the attributes that check it, and what an attribute cannot say listed in its comment.

```php
foreach ((new DtoPrinter())->print($openapi->components->schemas->items, 'App\Dto') as $class => $code) {
    file_put_contents("src/Dto/{$class}.php", $code);
}
```

It goes the other way too: the classes become schemas of the document.
