# PHPStan

After a rule about a value has passed, PHPStan knows what the value is.

```php
Assert::that($id)->isString()->notEmpty()->assert();
// $id is non-falsy-string from here on

if (Assert::isInteger($qty)->validate()) {
    // $qty is int here
}

Assert::that($page)->nullable()->isInteger()->greaterThan(0)->assert();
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
| `isString()`, `isInteger()`, `isFloat()`, `isBool()`, `isNull()`, `isArray()`, `isObject()`, `isIterable()`, `isCallable()`, `isNumeric()` | the type |
| `type('int\|string')`, `instanceOf(Order::class)` | the types, the class |
| `equal(5)`, `in(['a', 'b'])` | `5`, `'a'\|'b'` (strict comparisons with literals) |
| `notEmpty()` | the type without `null`, `false`, `0`, `''`, `'0'`, `[]` |
| `greaterThan(0)`, `between(1, 10)` on an `int` | `int<1, max>`, `int<1, 10>` |
| `nullable()` | the rest, or `null` |

Rules after `length()` or `count()` are about the measure, so they narrow nothing: `->isString()->length()->between(1, 10)` gives `string`.

## What does not

- A rule about data passed to `assert($data)`: it is about the data, not about a variable.
- A rule kept in a variable and run later: PHPStan sees only the call in front of it.
- Loose comparisons, `rule()`, `each()`, callbacks: they say nothing a type can carry.
