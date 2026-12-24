---
aside: false
pageClass: comparison-page
---

# Comparison

Symfony Validator and Laravel validation are what most PHP applications already use; Respect\Validation has the most rules; webmozart/assert is the usual guard of function arguments. The facts were checked on 12 December 2026, deep and long data on 25 December.

## Features

| | Assert | Symfony Validator | Respect\Validation | Laravel validation | webmozart/assert |
|---|---|---|---|---|---|
| Rules are objects you build once and reuse | yes | constraints, often as attributes on classes | yes | arrays of rule strings | no, functions |
| One field compared with another | any rule, any operand | `propertyPath` on objects, `Expression` | through a callback | some rules (`gte:field`, `same:field`, ...) | no |
| Negation of any rule | `not()`, composites by De Morgan | no | `not()` | no | no |
| All failures at once | yes | yes | `assert()` | yes | no, stops at the first |
| Failure as data | code, path, parameters | violations with path, code, parameters | a tree of exceptions | messages by field | an exception message |
| Phone numbers and postal codes | [by country](/assert/packages/countries) | no | yes | no | no |
| VAT numbers of the EU | [yes](./countries#vat-numbers), by the check digits | no, separate packages | of Poland | no, separate packages | no |
| National numbers | [15, of 7 countries](./countries#national-numbers) | no | 12, of 6 countries | no | no |
| Ready rules | ~80 | ~70 | 150+ | ~100 | ~90 |
| Attributes on DTOs | [yes](./classes) | yes | no | no | no |
| An object built from the data checked | [`hydrate()`](./classes#building-the-object) | with the Serializer, a second description | no | no | no |
| One value made into an object and back | [`#[FromData]`, `#[ToData]`](./classes#one-value-as-an-object) | with the Serializer, a normalizer | no | no | no |
| Rows of the database | [one query](./database) for all the values, Laravel and Symfony | `UniqueEntity`, an object at a time | no | `exists`, `unique` | no |
| In the framework's own validation | [Laravel, Symfony](./frameworks) | itself | no | itself | no |
| In the profiler of Symfony | [every check](./symfony#the-profiler), its time, what failed | the calls of the validator, what failed | no | no | no |
| Arguments of a function in one line | [`Guard::email($email)`](./guards) | no | no | no | yes |
| Psalm knows the type after a check | [the guards](./guards) | no | no | no | yes |
| PHPStan knows the type after a check | yes | no | no | no | yes, with a plugin |
| OpenAPI schemas from the rules and back | [yes](/assert/packages/open-api) | no | no | no | no |
| PHP | 8.3+ | 8.2+ for 7.4 | 8.5+ for 3.x | 8.3+ for 13.x | |

## Speed

The [benchmark](https://github.com/EugeneErg/Assert/tree/main/benchmarks) validates an order with N lines, each checked for a SKU pattern and a quantity between 1 and a limit taken from the order. PHP 8.3.6, illuminate/validation 13.45, symfony/validator 7.4, respect/validation 2.5 (3.x needs PHP 8.5). Symfony and Respect have no references between fields of an array: their rules are built per call with the limit read from the data. Time is the median of one validation.

### Valid order

| Lines | Assert | Assert, [compiled](./compiling) | Symfony | Laravel | Respect |
|---:|---:|---:|---:|---:|---:|
| 10 | 0.04 ms | 0.01 ms | 0.38 ms | 3.6 ms | 0.12 ms |
| 100 | 0.22 ms | 0.05 ms | 2.9 ms | 23 ms | 0.92 ms |
| 1 000 | 2.4 ms | 0.75 ms | 28 ms | 234 ms | 7.1 ms |
| 10 000 | 21 ms | 5.1 ms | 418 ms | 3 617 ms | 113 ms |

### Every line invalid, all errors collected

| Lines | Assert | Symfony | Laravel | Respect |
|---:|---:|---:|---:|---:|
| 100 | 2.1 ms, 0.2 MB | 4.9 ms, 0.1 MB | 31 ms, 0.4 MB | 9.1 ms, 4.5 MB |
| 1 000 | 21 ms, 2.0 MB | 43 ms, 0.8 MB | 301 ms, 3.3 MB | 156 ms, 44 MB |
| 10 000 | 317 ms, 20 MB | 440 ms, 7.8 MB | 3 337 ms, 32 MB | 1 596 ms, 441 MB |

- **On valid data**, plain Assert is about 3× faster than Respect, 12× faster than Symfony and 100× faster than Laravel. It [compiles](./compiling) the rule of a long list by itself after 40 elements; compiled from the start, it is another 3 to 4× faster. A rule with a callback is not compiled by itself.
- **On invalid data**, Assert is about 1.4 to 2× faster than Symfony, 10× faster than Laravel and 5× faster than Respect, which takes about 20× more memory for its tree of exceptions. Symfony keeps violations in about 2.5× less memory.

### An object built from the data

The same classes read by [`hydrate()`](./classes#building-the-object) and by Valinor 2.8 with its cache warmed up, in a warm process.

| Lines | valid, Assert | valid, Valinor | invalid, Assert | invalid, Valinor |
|---:|---:|---:|---:|---:|
| 1 | 0.03 ms | 0.16 ms | 0.10 ms | 0.19 ms |
| 10 | 0.05 ms | 0.49 ms | 0.52 ms | 0.57 ms |
| 100 | 0.52 ms | 3.1 ms | 3.4 ms | 2.7 ms |
| 1 000 | 3.3 ms | 20 ms | 30 ms | 32 ms |
| 10 000 | 39 ms | 222 ms | 309 ms | 640 ms |

### Deep and long data

Data come from anyone, so a check should take no longer than they are large. A tree of filters, where each is one of three classes and holds another, by the number of levels; in brackets with a mistake at the bottom. It was stopped after 20 seconds.

| Levels | Assert | Symfony | Laravel | Respect |
|---:|---:|---:|---:|---:|
| 5 | 0.4 ms (0.7 ms) | 0.8 ms (2.8 ms) | 3.1 ms (15 ms) | 4.9 ms (14 ms) |
| 10 | 0.6 ms (3.4 ms) | 4.2 ms (58 ms) | 18 ms (609 ms) | 229 ms (594 ms) |
| 15 | 1.0 ms (4.0 ms) | 36 ms (2.5 s) | 161 ms (17 s) | 11 s (> 2 GB) |
| 20 | 0.4 ms (6.4 ms) | 201 ms (> 20 s) | 733 ms (> 20 s) | > 20 s |
| 400 | 11 ms (194 ms) | > 20 s | > 20 s | |

Their rules cannot name themselves, so one is written for each level, and data deeper than the rule are not looked into.

The same rows checked for duplicates:

| Rows | Assert | Symfony | Laravel, `distinct` | Respect |
|---:|---:|---:|---:|---:|
| 1 000 | 2.2 ms | 17 ms | 41 ms | 7.4 ms |
| 4 000 | 5.8 ms | 252 ms | 236 ms | 271 ms |
| 16 000 | 27 ms | 4.1 s | 0.5 s | 3.8 s |

In a tree of one class, with no unions, nobody grows like that, and Assert is not the first: 400 levels take Respect 2.3 ms, Assert 7.5 ms and Symfony 8.4 ms, and a mistake at their bottom Symfony tells in 11 ms, Assert in 36 ms.

The numbers depend on the machine; the scripts are in the repository, so you can run them on yours.

## When to pick something else

- **You guard function arguments and check nothing else**: webmozart/assert depends on nothing and is faster by parts of a microsecond. [assert-guard](./guards) is for a project whose classes Assert checks already: one line too, and the same messages.
- **Your PHP is below 8.3**: Symfony Validator 7.4 runs on 8.2, and older versions of the others on older PHP.
