---
aside: false
pageClass: comparison-page
---

# Comparison

PHP collection libraries differ in three things: whether the element type is checked at runtime, whether a collection can change, and whether a subclass can carry the rules of the domain. The table compares the libraries most often used for typed collections; the facts were checked in December 2026.

## Features

| | Element type checked at runtime | Immutable | Domain subclasses with invariants |
|---|---|---|---|
| PHP arrays + PHPDoc | no | no | no |
| ramsey/collection | yes | no | subclasses, no invariant hook |
| loophp/collection, noctud/collection | no | yes | no |
| **eugeneerg/collections** | yes | yes | yes |

The niche is the combination: immutable collections whose element type is enforced at runtime and checked statically, declared as small domain classes.

## Speed

The [benchmark](https://github.com/EugeneErg/Collections/tree/main/benchmarks) runs a typical chain — filter, sort by a field, take ten, map — on n objects. PHP 8.3.6, ramsey/collection 2.1, phpbench; the mode of 3 × 20 runs after a warm-up. More numbers, and what they mean for your code: [Performance](./performance).

| n | Arrays | **This library** | With an O(n) invariant | ramsey/collection |
|---:|---:|---:|---:|---:|
| 10 | 0.002 ms | 0.005 ms | 0.009 ms | 0.008 ms |
| 1 000 | 0.25 ms | 0.11 ms | 0.40 ms | 1.4 ms |
| 100 000 | 54 ms | 22 ms | 70 ms | 270 ms |

The arrays use `usort()` with a comparator, as such code usually does; `sortBy()` computes each key once and sorts with `array_multisort()`, which is why it wins here. Building a list of 100 000 objects from an array takes 4.7 ms here and 10 ms with ramsey/collection.

## When to pick something else

- **You need mutation.** These collections are immutable by design. ramsey/collection checks the element type at runtime and lets you change a collection in place.
- **You want lazy pipelines** over large or endless iterables, where nothing is computed until it is read: loophp/collection.
- **Hot loops over millions of scalars.** A collection is an object around an array; for raw number crunching a plain array is faster.
- **Data you only pass through.** A decoded JSON payload that goes straight into a template does not need a type; an array with PHPDoc is enough.
