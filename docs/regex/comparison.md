---
aside: false
pageClass: comparison-page
---

# Comparison

## Generating strings

### Patterns nobody picked

The [benchmark](https://github.com/EugeneErg/RegularExpression/tree/main/benchmarks/generators) takes the 671 different patterns written as a string literal in `preg_*` calls in the code of Laravel, Symfony, Respect/Validation, Carbon and the libraries they bring, and asks each generator for one string. PCRE then checks it: does the pattern match the whole string, or find a match in it as `preg_match()` searches?

| | This library | PHPRegex generator | ReverseRegex | RegRev | Faker `regexify()` |
|---|---:|---:|---:|---:|---:|
| Version | 2.7 | 2.0.0-RC1 | 0.8.0 | 0.4.0 | 1.24 |
| Matched as a whole | **659** | 647 | 298 | 336 | 170 |
| A match found in it | 12 | 17 | 36 | 34 | 137 |
| Not matched | 0 | 0 | 102 | 97 | 364 |
| Pattern refused or error | 0 | 7 | 235 | 204 | 0 |

Twelve of the patterns match no string as a whole — `(And|Or)(?=[A-Z])` wants a letter after the match — so "a match found in it" is the best any generator can do for them; this library makes those with [`generateContaining()`](/regex/generating#patterns-for-searching).

### The PCRE2 test suite

The 1 378 patterns of the PCRE2 test suite that some subject of the suite matches as a whole: recursion, conditionals, verbs and everything else. This library's generator was fixed on this set, so for it the table above is the independent one.

| | This library | PHPRegex generator | ReverseRegex | RegRev |
|---|---:|---:|---:|---:|
| Matched as a whole | **1 378** | 1 348 | 220 | 234 |
| A match found in it | 0 | 10 | 71 | 68 |
| Not matched | 0 | 0 | 180 | 647 |
| Pattern refused or error | 0 | 20 | 907 | 429 |

### Speed

A pattern read once and 20 strings made from it, over the 671 patterns:

| | Median | 90th percentile |
|---|---:|---:|
| This library | **17 µs** | 47 µs |
| PHPRegex generator | 73 µs | 116 µs |

The first string of a pattern costs more, reading it: 25 ms at the median in a fresh process for this library, 82 ms for PHPRegex. ReverseRegex, RegRev and `regexify()` are quicker still on what they support.

### What else they offer

| | This library | PHPRegex generator | ReverseRegex | RegRev | Faker `regexify()` |
|---|---|---|---|---|---|
| Length you ask for | min and max, aimed at while building | `maxRepetition` | no | no | no |
| Non-matching strings | near misses of a matching string | yes | no | no | no |
| Strings for search patterns | `generateContaining()` | yes | no | no | no |
| Several different strings | `generateMany()` | by calling again | by calling again | by calling again | `unique()` |
| Faker formatter | `$faker->regex()`, `regexNot()` | no | no | no | built in |
| Reproducible | a seeded `Randomizer`, or `$faker->seed()` | a seed | a seeded random source | `mt_srand()` | `$faker->seed()` |

## Wrappers of preg_*

| | This library | composer/pcre | spatie/regex | T-Regx |
|---|---|---|---|---|
| Errors as exceptions | yes | yes | yes | yes |
| Match as an object | `MatchResult` | arrays, or result objects with `Regex` | `MatchResult` | yes |
| Pattern as an object | yes | no, static calls | no, static calls | yes |
| Types of matches for PHPStan | yes, from the pattern's groups | yes | no | no |
| Values from users in a pattern | `template()` | no | no | prepared patterns |
| Patterns in a pattern, groups renumbered | `template()` | no | no | `template()`, `builder()`: deprecated in 0.41.5 |
| Syntax tree, groups, lengths | yes | no | no | no |
| String generation | yes | no | no | no |

composer/pcre is the standard choice for a safer `preg_*` — Composer itself depends on it — and T-Regx has the richest matching API, with more ways to build patterns.

## Analysing patterns

| | This library | PHPRegex |
|---|---|---|
| Syntax tree of PCRE2 | yes, immutable nodes | yes, immutable nodes |
| Checked against PCRE | the whole PCRE2 test suite: groups, every subject matched by the pattern written back | compile verdicts on the PCRE2 test suite, matches on 212 patterns |
| Pattern in words | `Explainer` | yes |
| Pattern as a picture | `Diagram`: a railroad diagram in SVG | yes |
| ReDoS | `ReDoS\Detector`: reported only when PCRE itself gives up on the input built, which is returned | yes |
| PCRE versions | `Pcre\Requirements`: the release each piece of syntax needs, 10.23–10.47, checked against PCRE2 10.42 on the suite | validation as a chosen release would |
| PHPStan | invalid patterns, unknown groups, in replacements too, ReDoS, types of matches; `preg_*()` calls included | yes |
| Lint rules | `Linter`: 41 rules, four of them by proof over the whole pattern, your own added, any left out, each tested on the PCRE2 suite and real patterns; in PHPStan and Psalm; `vendor/bin/regex lint` for one pattern, `vendor/bin/regex scan` for a codebase, as text, JSON or GitHub annotations | 57 rules on patterns; a CLI that scans code, with five report formats; PHPStan |
| Optimising | `Optimizer`: each rewrite proven to give the same `$matches`; checked by PCRE on strings where it is beyond proof | each rewrite proven equal by automata |
| Two patterns | `Comparer`: the same `$matches`, one including the other, nothing in common, or the shortest string that refutes it; lookarounds and atomic groups too | equivalence, intersection and subset, by automata |
| Laravel, Symfony | their patterns in routes, validation rules and constraints, checked through PHPStan and Psalm | packages of their own |
| Psalm | a plugin: invalid patterns, ReDoS, lint, `preg_*()` calls, Laravel and Symfony, types of groups | yes |
| Rector | optimizing patterns, plain text to `str_replace()` and `explode()` | yes |
| Other languages | JavaScript, Python, Go and Rust: the same matches and groups, checked in each engine; what is not the same is refused | JavaScript, HTML, Python, Go and Rust, with the losses reported |
| Language server | findings in place, a pattern in words with examples, fixes proven to match the same | findings, hover, fixes, completion |
| MCP server for coding agents | checking, running, comparing with proof, examples, explaining, simplifying, writing for JavaScript, Python, Go and Rust, and from JavaScript | validating, explaining, formatting, transpiling, ReDoS; a release candidate |

PHPRegex is the toolkit for auditing the patterns of a codebase: more rules, more report formats, and a language server that completes patterns too. This library reads patterns to make strings from them and proves its reading against PCRE match by match; its ReDoS check reports only what PCRE confirms.

## When to pick something else

- **You only want `preg_*` that cannot fail silently**: composer/pcre.
- **You build many patterns from user input in different ways**: T-Regx.
- **You want patterns completed as you type**: PHPRegex.
- **Your formats are simple and Faker is already there**: `regexify()` covers classes and quantifiers — and 170 of the 671 patterns above as a whole.
- **You need a library with years of use**: every one above has more users than this one.
