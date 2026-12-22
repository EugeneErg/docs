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

The same [tasks](https://github.com/EugeneErg/Collections/tree/main/benchmarks/rivals) in every library: 1 000 objects, microseconds, the best of 60 runs on one machine. PHP 8.5, December 2026, eugeneerg/collections 1.4.2 and the versions above.

| | **This library** | ramsey | loophp, `strict()` | noctud, no type check | eboreum |
|---|---:|---:|---:|---:|---:|
| A list from an array | 22 | 64 | 120 | 0.1 | 19 |
| A list, one element at a time | 74 | 72 | — | 31 | — |
| filter → sort → take 10 → map | 67 | 742 | 461 | 196 | 164 |
| filter → map → first | 39 | 62 | 10 | 4 | 37 |
| A map with object keys | 195 | — | — | 111 | — |
| 1 000 lookups by object key | 113 | — | — | 84 | — |
| A map `string => int` | 100 | 107 | — | 0.1 | — |
| 1 000 lookups by string key | 48 | 60 | — | 38 | — |

noctud/collection does not look at the elements, so it only keeps the array it is given. loophp/collection and the `Sequence` of noctud/collection are lazy: when only the first result matters, they stop at it. How this library compares with plain arrays: [Performance](./performance).

## When to pick something else

- **You need mutation.** These collections are immutable by design. ramsey/collection checks the element type at runtime and lets you change a collection in place; noctud/collection has a mutable variant of every type.
- **You want lazy pipelines** over large or endless iterables, where nothing is computed until it is read: loophp/collection, or the `Sequence` of noctud/collection.
- **Hot loops over millions of scalars.** A collection is an object around an array; for raw number crunching a plain array is faster.
- **Data you only pass through.** A decoded JSON payload that goes straight into a template does not need a type; an array with PHPDoc is enough.
