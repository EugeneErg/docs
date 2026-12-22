# Compiling

A rule that runs many times can be compiled: its check is written once as plain PHP code that reads the data directly, with no objects per rule.

```php
$rules = Assert::all(
    Assert::key('id')->isString()->length()->between(1, 36),
    Assert::key('lines')->isArray()->each(Assert::all(
        Assert::key('sku')->isString()->regex('/^[A-Z0-9-]+$/'),
        Assert::key('qty')->isInt()->between(1, Assert::parent(2, 'maxQty')),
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

Types, comparisons and `between`, strict `equal` and `in`, `empty`, `exists`, patterns, formats, `length()`, `byteLength()` and `count()`, callbacks (called as they are), chains with `optional()` and `nullable()`, `all`, `any`, `not`, `when`, `each` and `some`, references up the data with `parent()`.

Everything else still works: a rule or an expression class of your own, loose comparisons, `keys()` and `eachKey()` are called from the code as objects, in the node of the data they stand in.

The code is pruned as it is written: a check already made on the same path is not made again (`isString()->length()` checks the type once), and a length, a count or a proven int needs no guard before a comparison. Data that pass make no object at all: the node of the data is made only when a rule of your own asks for it.

## A plain function

For a hot path, the check alone, with no method call around it:

```php
$valid = Assert::compile($rule)->closure();   // Closure(mixed): bool

$valid($callbackData) || throw new InvalidArgumentException('callback_data: 1 to 64 bytes');
```

A string of 1 to 64 characters takes about 75 ns this way, against 25–40 ns for the same `if` written by hand.

## When to compile

- **The rule is reused**: a request body checked on every call, a list of records. Compiling takes longer than one check, so build the compiled rule once and keep it, as you keep the rule.
- **Most data are valid**: that is where the time goes. On invalid data compiling changes nothing.

A long list needs no call. `each()` compiles the rule of its elements in the process after 40 checks, about what compiling costs, and a [class with attributes](./classes) is compiled the same way, in `Assert::attributes()` and `Assert::hydrate()`. A request with a few rows compiles nothing; a list of 1 000 rows is checked about 6× faster and becomes objects about 4× faster. There is nothing to set up, no files to write and none to clear. A rule with a callback or a rule class of your own is never compiled by itself: your code is called once for each value.

A compiled rule is a rule: it can be put inside other rules, negated, and translated like any other.

## Speed

1 000 lines of a valid order, from the [benchmark](https://github.com/EugeneErg/Assert/tree/main/benchmarks):

| Assert | Assert, compiled | Respect\Validation | Laravel |
|---:|---:|---:|---:|
| 2.4 ms | 0.75 ms | 7.1 ms | 234 ms |
