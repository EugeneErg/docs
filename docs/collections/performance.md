# Performance

A collection is an object around an array, with a type check when elements enter and an invariant check for every new instance. This page shows what that costs, measured with [phpbench](https://github.com/phpbench/phpbench); the benchmarks are in the repository, in [`benchmarks/`](https://github.com/EugeneErg/Collections/tree/main/benchmarks). How this compares with other libraries: [Comparison](./comparison#speed).

Setup: eugeneerg/collections 1.4.2, PHP 8.3.6, no OPcache JIT, a two-core cloud VM, December 2026. Each number is the better of two runs; a run is the mode of 3 iterations × 20 revolutions after a warm-up, repeated until they agree within 6%. Compare them with each other, not with your hardware.

## Building

A list of `Item` objects:

| | 10 | 1 000 | 100 000 |
|---|---|---|---|
| Array, `$copy[] = $item` | < 1 µs | 12 µs | 2.1 ms |
| `Items::fromIterable($array)` | 1 µs | 37 µs | 3.5 ms |
| `Items::builder()`, `add()` per item | 3 µs | 0.25 ms | 16 ms |
| ramsey/collection, `new RamseyItems($array)` | 1 µs | 109 µs | 12 ms |
| `append()` in a loop | 9 µs | 2.5 ms | — (O(n²)) |

- **From an array, use `fromIterable()`**: two to three times the cost of copying an array, the type check included. The collection shares the memory of the array.
- **The builder is for collecting one element at a time** (a loop with conditions, two results at once). It is linear, but each `add()` is a method call; if you already have an array, `fromIterable()` is about five times faster.
- **Never `append()` in a loop**: every call copies the collection.

## A chain

`filter(price ≥ 500) → sortBy(price) → take(10) → map(price)`:

| | 10 | 1 000 | 100 000 |
|---|---|---|---|
| Arrays: `array_filter`, `usort`, `array_slice`, `array_map` | 2 µs | 0.33 ms | 67 ms |
| `Items` | 4 µs | 0.13 ms | 33 ms |
| `Cart`: the same with an O(n) invariant (one line per SKU) | 12 µs | 0.37 ms | 84 ms |
| ramsey/collection: `filter`, `sort('price')` | 10 µs | 2.0 ms | 404 ms |

- **The chain is not slower than typical array code**, here even faster: `sortBy()` computes each key once and sorts with `array_multisort()`, where the usual `usort()` calls a comparator about n log n times. Hand-written arrays with `array_multisort()` would win back the difference.
- **An invariant runs for every intermediate result.** The `Cart` invariant is O(n), so the chain of three operations costs about three times more. For a domain collection of tens or hundreds of elements this is microseconds; for 100 000 elements keep invariants cheap, or check the expensive ones once, at the boundary.

## A map by value object

`ItemsById`, keyed by `Sku implements Hashable`, against an array keyed by the SKU string:

| | 10 | 1 000 | 100 000 |
|---|---|---|---|
| Array index | 1 µs | 34 µs | 6.4 ms |
| `ItemsById::builder()`, `put()` per item | 5 µs | 0.36 ms | 49 ms |
| n lookups in the array | < 1 µs | 21 µs | 2.2 ms |
| n lookups with `$map->get(new Sku(...))` | 3 µs | 0.20 ms | 22 ms |

A lookup by an object key is about 10 times slower than by a string in an array: `identity()` is called and hashed for every key. The price buys exact keys: `"1"`, `1` and `1.0` stay different keys, and two equal `Sku` instances are one key. For hot paths over plain strings, a plain array is the right tool.

## Memory

A list or a map made from an array shares its memory, until PHP has a reason to copy it. A map of 100 000 `string => int` takes nothing on top of the array it is made from. Object keys and strings such as `"1"`, which PHP arrays would turn into an int, are stored next to the values.

## Summary

- Building and chains cost a small constant factor over arrays, and are linear.
- Domain collections of up to a few thousand elements: the overhead is microseconds, below anything a request does with a database.
- Large data: build with `fromIterable()`, keep invariants O(1) or check them once, prefer string keys for big lookup tables.

::: info Found by these benchmarks
Until 1.4.1, `MapBuilder` and `SetBuilder` copied every entry collected so far on each `put()`/`add()`: building a map of 100 000 entries took about two minutes. Update if you build large maps or sets. Until 1.4.2, every map entry was an array of its own, and a map of 100 000 `string => int` took 30 MB.
:::
