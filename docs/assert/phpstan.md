# PHPStan

After a rule about a value has passed, PHPStan knows what the value is.

```php
Assert::that($id)->isString()->notEmpty()->assert();
// $id is non-falsy-string from here on

if (Assert::isInt($qty)->validate()) {
    // $qty is int here
}

Assert::that($page)->nullable()->isInt()->greaterThan(0)->assert();
// $page is int<1, max>|null
```

## Setup

With [phpstan/extension-installer](https://github.com/phpstan/extension-installer) there is nothing to do: the extension is registered by the package. Without it, add the extension to your config:

```neon
includes:
    - vendor/eugene-erg/assert/extension.neon
```

The extension needs nothing at runtime: PHPStan loads it, your code does not.

## What narrows

| Rule | Type after |
|---|---|
| `isString()`, `isInt()`, `isFloat()`, `isBool()`, `isNull()`, `isArray()`, `isObject()`, `isIterable()`, `isCallable()`, `isNumeric()` | the type |
| `type('int\|string')`, `instanceOf(Order::class)` | the types, the class |
| `equal(5)`, `in(['a', 'b'])` | `5`, `'a'\|'b'` (strict comparisons with literals) |
| `notEmpty()` | the type without `null`, `false`, `0`, `''`, `'0'`, `[]` |
| `greaterThan(0)`, `between(1, 10)` on an `int` | `int<1, max>`, `int<1, 10>` |
| `nullable()` | the rest, or `null` |

Rules after `length()` or `count()` are about the measure, so they narrow nothing: `->isString()->length()->between(1, 10)` gives `string`.

## Elements only the PHPDoc names

Assert reads attributes, not PHPDoc. A list whose PHPDoc says `list<Line>` while no `#[Each]` does is hydrated as a list of arrays, and nothing fails until the code calls a method of `Line`. PHPStan tells it before:

```php
#[A\Keys(A\KeyCase::Snake)]
final readonly class Order
{
    /**
     * @param list<Line> $lines
     */
    public function __construct(public array $lines) {}
}
```

```
PHPDoc says the elements of App\Order::$lines are App\Line, but #[Each] does not, and Assert reads only attributes.
💡 Name the class for Assert: #[Each(\App\Line::class)]
```

It looks at the classes data are read as: those given to `Assert::hydrate()` or `Assert::attributes()`, those with an attribute of Assert, and those they hold or extend. It is silent where no attribute can tell the elements: scalars, elements of several classes, `null` among them, interfaces and classes of PHP.

Name readers and attributes of your own:

```neon
parameters:
    assert:
        readers:
            - App\Http\Reader::read      # takes the class first, or named "class"
        marks:
            - App\Http\FromRequest       # over a class or its property
```

The identifier to ignore it by is `assert.unnamedElements`.

## What does not

- A rule about data passed to `assert($data)`: it is about the data, not about a variable.
- A rule kept in a variable and run later: PHPStan sees only the call in front of it.
- Loose comparisons, `rule()`, `each()`, callbacks: they say nothing a type can carry.
