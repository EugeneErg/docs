# Compiling

A rule that runs many times can be compiled: its check is written once as plain PHP code that reads the data directly, with no objects per rule.

```php
$rules = Assert::all(
    Assert::key('id')->isString()->length()->between(1, 36),
    Assert::key('lines')->isArray()->each(Assert::all(
        Assert::key('sku')->isString()->matchesRegularExpression('/^[A-Z0-9-]+$/'),
        Assert::key('qty')->isInteger()->between(1, Assert::parent(2, 'maxQty')),
    )),
);

$order = Assert::compile($rules);   // once, like the rule

$order->validate($data);            // true or false, ~20× faster on valid data
$order->violations($data);          // exactly the violations of $rules
$order->assert($data);
```

## How it works

The compiled code only answers one question: do the data pass? For the rule above it looks like this:

```php
foreach ($lines as $key => $line) {
    $sku = \is_array($line) ? ($line['sku'] ?? null) : Runtime::read($line, 'sku');
    if (!\is_string($sku)) {
        return false;
    }
    if (!(preg_match('/^[A-Z0-9-]+$/', $sku) === 1)) {
        return false;
    }
    // ...
}
```

When the answer is no, the rule itself is asked for the violations. So messages, paths, translations and `anyOf` alternatives are always those of the rule: there is no second implementation to drift apart. Invalid data take as long as without compiling; the code stops at the first failure.

## What becomes code

Types, comparisons and `between`, strict `equal` and `in`, `empty`, `exists`, patterns, `length()` and `count()`, chains with `optional()` and `nullable()`, `all`, `any`, `not`, `when`, `each` and `some`, references up the data with `parent()`.

Everything else still works: a callback, a rule or an expression class of your own, loose comparisons, `keys()` and formats are called from the code as objects, in the node of the data they stand in.

## When to compile

- **The rule is reused**: a request body checked on every call, a list of records. Compiling takes longer than one check, so build the compiled rule once and keep it, as you keep the rule.
- **Most data are valid**: that is where the time goes. On invalid data compiling changes nothing.

A compiled rule is a rule: it can be put inside other rules, negated, and translated like any other.

## Speed

1 000 lines of a valid order, from the [benchmark](https://github.com/EugeneErg/Assert/tree/main/benchmarks):

| Assert | Assert, compiled | Respect\Validation | Laravel |
|---:|---:|---:|---:|
| 8.7 ms | 0.40 ms | 6.0 ms | 157 ms |
