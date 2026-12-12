---
aside: false
pageClass: comparison-page
---

# Comparison

PHP collection libraries differ in three things: whether the element type is checked at runtime, whether a collection can change, and whether a subclass can carry the rules of the domain.

## Features

| | Element type checked at runtime | Immutable | Domain subclasses with invariants |
|---|---|---|---|
| PHP arrays + PHPDoc | no | no | no |
| ramsey/collection | yes | no | subclasses, no invariant hook |
| loophp/collection, noctud/collection | no | yes | no |
| **eugeneerg/collections** | yes | yes | yes |

The niche is the combination: immutable collections whose element type is enforced at runtime and checked statically, declared as small domain classes.

## When to pick something else

- **You need mutation.** These collections are immutable by design. ramsey/collection checks the element type at runtime and lets you change a collection in place.
- **You want lazy pipelines** over large or endless iterables, where nothing is computed until it is read: loophp/collection.
- **Hot loops over millions of scalars.** A collection is an object around an array; for raw number crunching a plain array is faster.
- **Data you only pass through.** A decoded JSON payload that goes straight into a template does not need a type; an array with PHPDoc is enough.
