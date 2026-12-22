---
aside: false
pageClass: comparison-page
---

# Comparison

PHP collection libraries differ in whether the element type is checked at runtime, whether a collection can change, and whether a subclass can carry the rules of the domain. ramsey/collection and loophp/collection are the most installed of these; noctud/collection and eboreum/collections are the closest to this library. The facts were checked on 22 December 2026 in the source of ramsey/collection 2.1.1, loophp/collection 7.6.1, noctud/collection 0.2.1 and eboreum/collections 3.0.0.

## Features

| | **This library** | ramsey/collection | loophp/collection | noctud/collection | eboreum/collections |
|---|---|---|---|---|---|
| Element type checked at runtime | yes | yes | on request, `strict()` | no; keys of string and int maps are | yes |
| Immutable | yes | no | yes, lazy | both variants | yes |
| Your own typed classes | one constant | one method, `getType()` | no, the class is final | a trait and a constructor | one method, `isElementAccepted()` |
| Rule for the whole collection | checked for every new instance | not after `filter()`, which clones | no | in your constructor, which operations that keep the type call again | not after `withFiltered()`, which clones |
| Maps with objects as keys | yes | no | keys of any type, looked up by a scan | yes | no |
| PHP | 8.2 | 8.1 | 8.1 | 8.4 | 8.5 |

What this library adds is the combination: the element type is enforced at runtime, PHPStan checks that the declared type matches `@extends`, and a rule such as *never empty* or *one line per product* holds after every operation. With noctud/collection you can keep such rules too, and check the type of the elements yourself in the constructor.

## Speed

The [benchmark](https://github.com/EugeneErg/Collections/tree/main/benchmarks) runs a typical chain — filter, sort by a field, take ten, map — on n objects. PHP 8.3.6, ramsey/collection 2.1, phpbench; the mode of 3 × 20 runs after a warm-up. More numbers, and what they mean for your code: [Performance](./performance).

| n | Arrays | **This library** | With an O(n) invariant | ramsey/collection |
|---:|---:|---:|---:|---:|
| 10 | 0.002 ms | 0.005 ms | 0.009 ms | 0.008 ms |
| 1 000 | 0.25 ms | 0.11 ms | 0.40 ms | 1.4 ms |
| 100 000 | 54 ms | 22 ms | 70 ms | 270 ms |

The arrays use `usort()` with a comparator, as such code usually does; `sortBy()` computes each key once and sorts with `array_multisort()`, which is why it wins here. Building a list of 100 000 objects from an array takes 4.7 ms here and 10 ms with ramsey/collection.

## When to pick something else

- **You need mutation.** These collections are immutable by design. ramsey/collection checks the element type at runtime and lets you change a collection in place; noctud/collection has a mutable variant of every type.
- **You want lazy pipelines** over large or endless iterables, where nothing is computed until it is read: loophp/collection, or the `Sequence` of noctud/collection.
- **Hot loops over millions of scalars.** A collection is an object around an array; for raw number crunching a plain array is faster.
- **Data you only pass through.** A decoded JSON payload that goes straight into a template does not need a type; an array with PHPDoc is enough.
