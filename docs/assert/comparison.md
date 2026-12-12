---
aside: false
pageClass: comparison-page
---

# Comparison

Symfony Validator and Laravel validation are what most PHP applications already use; Respect\Validation has the most rules; webmozart/assert is the usual guard of function arguments. The facts were checked on 12 December 2026.

## Features

| | Assert | Symfony Validator | Respect\Validation | Laravel validation | webmozart/assert |
|---|---|---|---|---|---|
| Rules are objects you build once and reuse | yes | constraints, often as attributes on classes | yes | arrays of rule strings | no, functions |
| One field compared with another | any rule, any operand | `propertyPath` on objects, `Expression` | through a callback | some rules (`gte:field`, `same:field`, ...) | no |
| Negation of any rule | `not()`, composites by De Morgan | no | `not()` | no | no |
| All failures at once | yes | yes | `assert()` | yes | no, stops at the first |
| Failure as data | code, path, parameters | violations with path, code, parameters | a tree of exceptions | messages by field | an exception message |
| Ready rules | ~80 | ~70 | 150+ | ~100 | ~90 |
| Attributes on DTOs | [yes](./classes) | yes | no | no | no |
| An object built from the data checked | [`hydrate()`](./classes#building-the-object) | with the Serializer, a second description | no | no | no |
| In the framework's own validation | [Laravel, Symfony](./frameworks) | itself | no | itself | no |
| PHPStan knows the type after a check | yes | no | no | no | yes, with a plugin |
| OpenAPI schemas from the rules and back | [yes](/assert/packages/open-api) | no | no | no | no |
| PHP | 8.3+ | 8.2+ for 7.4 | 8.5+ for 3.x | 8.3+ for 13.x | |

## Speed

The [benchmark](https://github.com/EugeneErg/Assert/tree/main/benchmarks) validates an order with N lines, each checked for a SKU pattern and a quantity between 1 and a limit taken from the order. PHP 8.3.6, illuminate/validation 13.45, symfony/validator 7.4, respect/validation 2.5 (3.x needs PHP 8.5). Symfony and Respect have no references between fields of an array: their rules are built per call with the limit read from the data. Time is the median of one validation.

### Valid order

| Lines | Assert | Assert, [compiled](./compiling) | Symfony | Laravel | Respect |
|---:|---:|---:|---:|---:|---:|
| 10 | 0.10 ms | 0.01 ms | 0.26 ms | 1.7 ms | 0.08 ms |
| 100 | 0.87 ms | 0.04 ms | 1.9 ms | 15 ms | 0.49 ms |
| 1 000 | 8.7 ms | 0.39 ms | 19 ms | 152 ms | 4.5 ms |
| 10 000 | 86 ms | 4.0 ms | 190 ms | 1 612 ms | 46 ms |

### Every line invalid, all errors collected

| Lines | Assert | Symfony | Laravel | Respect |
|---:|---:|---:|---:|---:|
| 100 | 1.4 ms, 0.2 MB | 2.3 ms, 0.1 MB | 20 ms, 0.4 MB | 6.6 ms, 4.5 MB |
| 1 000 | 14 ms, 2.0 MB | 22 ms, 0.8 MB | 205 ms, 3.3 MB | 82 ms, 44 MB |
| 10 000 | 159 ms, 20 MB | 219 ms, 7.8 MB | 2 139 ms, 32 MB | 905 ms, 441 MB |

- **Compiled**, Assert checks valid data about 12× faster than Respect, 50× faster than Symfony and 400× faster than Laravel. Compiling does not change invalid data: the rule collects the violations.
- **Against Symfony**, plain Assert is about 2× faster on valid data and 1.5× on invalid. Symfony keeps violations in about 2.5× less memory.
- **Against Laravel**, plain Assert is about 18× faster on valid data and 13× on invalid.
- **Against Respect**, plain Assert is about 2× slower on valid data: each of its rules resolves its operands, because any of them can be a reference into the data. On invalid data it is about 6× faster and uses about 20× less memory, because Respect builds a tree of exceptions for its messages.

The numbers depend on the machine; the script is in the repository, so you can run it on yours.

## When to pick something else

- **You only guard function arguments** and want Psalm to narrow types after the check, or want no objects at all: webmozart/assert. With PHPStan, Assert [narrows types too](./phpstan).
- **You live in the Symfony profiler** or need its constraints that reach outside the data (`UniqueEntity`): Symfony Validator; Assert's [adapter](./frameworks) still runs beside it.
- **Your rules read the database** (`exists:users,id`, `unique:...`) inside Laravel forms: Laravel validation for those, Assert for the rest through its [adapter](./frameworks).
- **You need one of 150+ ready rules** (phone numbers, postal codes, national IDs of many countries): Respect\Validation.
