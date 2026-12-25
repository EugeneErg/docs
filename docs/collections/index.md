---
layout: home

hero:
  name: Collections
  text: Immutable typed collections for PHP
  tagline: Declare Users, OrderLines or Tags in four lines. A wrong element fails at runtime and in PHPStan; a broken invariant fails the moment it appears.
  actions:
    - theme: brand
      text: Get started
      link: /collections/getting-started
    - theme: alt
      text: Why this library?
      link: /collections/why
    - theme: alt
      text: Comparison
      link: /collections/comparison

features:
  - title: Checked twice
    details: Users::of($order) throws InvalidElementType, and PHPStan reports it before you run anything. The extension even checks that TYPE matches @extends.
  - title: Domain collections
    details: A subclass with one constant is a typed list, map or set. Add methods and invariants — "a cart never has two lines for one product" — and every operation keeps them.
  - title: Immutable by the language
    details: readonly classes, so subclasses are readonly too. Every operation returns a new collection; there is no ArrayAccess to write through by mistake.
  - title: Types flow through chains
    details: filter() keeps Users, map() gives ImmutableList<U>, groupBy() gives ImmutableMap<K, Users>, in PHPStan and Psalm. lazy() runs a chain one element at a time and stops as soon as the result is known.
  - title: Maps and sets that keep keys exact
    details: 'The string "1", the int 1, the float 1.0 and true are four keys. Objects are keys too, compared by instance or by identity() when they implement Hashable.'
  - title: Tested to the last mutant
    details: PHP 8.2–8.5, PHPStan at max with strict rules, 100% mutation score with Infection, no runtime dependencies.
---
