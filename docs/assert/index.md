---
layout: home

hero:
  name: Assert
  text: Composable validation rules for PHP
  tagline: Build a rule once, run it on any data. Compare one field with another, negate anything correctly, and get every failure back with its path, code and parameters.
  actions:
    - theme: brand
      text: Get started
      link: /assert/getting-started
    - theme: alt
      text: Why this library?
      link: /assert/why
    - theme: alt
      text: Comparison
      link: /assert/comparison

features:
  - title: Classes check and build
    details: Attributes on a DTO are its rules; Assert::hydrate() checks the data and builds the object, its nested classes, enums, dates and collections too.
  - title: References between fields
    details: Compare from with to, a line's qty with a limit two levels up, or the length of a string with a number. Missing keys resolve to null; exists() requires them.
  - title: Negation done right
    details: not() flips any rule, including all, any, each and some, by De Morgan's laws. Type preconditions are never negated, so not(lessThan(x, 5)) still rejects null.
  - title: Every failure, structured
    details: Each violation carries a code, a path like items[1].qty, a message and its parameters, ready to return from an API or to translate.
  - title: Requests, frameworks, documents
    details: Small packages around it read HTTP requests, work inside Laravel and Symfony, and write the OpenAPI document from the same classes. Take only those you need.
    link: /assert/extensions
    linkText: What you can add
  - title: Tested to the last mutant
    details: PHP 8.3+, PHPStan at max with strict rules, 100% line coverage and a 100% mutation score with Infection, no runtime dependencies.
---
