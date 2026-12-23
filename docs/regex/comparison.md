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
| Version | 3.11 | 2.0.0-RC1 | 0.8.0 | 0.4.0 | 1.24 |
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
| This library | **8 µs** | 25 µs |
| PHPRegex generator | 89 µs | 138 µs |

The first string of a pattern costs more, reading it: 36 ms at the median in a fresh process for this library, 116 ms for PHPRegex. ReverseRegex, RegRev and `regexify()` are quicker still on what they support.

### PHPRegex in development

2.0.0-RC1 is its newest release. Its repository on 22 December 2026 does better: 655 of the 671 patterns matched as a whole and no errors, 1 359 of the 1 378, and 11 µs a string at the median.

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
| Laid out over lines | `Formatter`: with the `x` modifier, each line in words if asked; read again and compared | yes, read again and compared; and back to one line |
| Pattern as a picture | `Diagram`: a railroad diagram in SVG | yes |
| ReDoS | `ReDoS\Detector`: reported only when PCRE itself gives up on the input built, which is returned with the length it takes | read from the pattern by automata, an input for most; a mode that tries it in PCRE |
| PCRE versions | the release each piece of syntax needs, checked against PCRE2 10.42 on the suite; for the PHP versions of a project, what some of them refuse, of a pattern the running PHP takes | validation as any chosen release or range would |
| Patterns from users | `PatternGuard`, a constraint for Symfony, a rule for Laravel | a constraint for Symfony, a rule for Laravel |
| PHPStan | invalid patterns, unknown groups, in replacements too, ReDoS, types of matches; `preg_*()` calls included | yes |
| Lint rules | `Linter`: 50 rules, seven of them by proof over the whole pattern, your own added, any left out, each tested on the PCRE2 suite and real patterns; in PHPStan and Psalm; `vendor/bin/regex lint` for one pattern, `vendor/bin/regex scan` for a codebase, in seven report formats, SARIF and GitLab among them, with a baseline | 57 rules on patterns; a CLI that scans code, with five report formats; PHPStan |
| Calls read in code | `preg_*()`, `filter_var()`, `RegexIterator`; composer/pcre, nette/utils, spatie/regex, Laravel and Symfony strings, Finder; PHPUnit, Pest, webmozart/assert, beberlei/assert, Respect\Validation; your own | the same but for Laravel's fluent strings, Symfony's strings, Finder, Pest and Respect\Validation; your own, by an attribute too |
| Optimising | `Optimizer`: each rewrite proven to give the same `$matches`; checked by PCRE on strings where it is beyond proof | each rewrite proven equal by automata |
| Two patterns | `Comparer`: the same `$matches`, one including the other, nothing in common, or the shortest string that refutes it; lookarounds and atomic groups too | equivalence, intersection and subset, by automata |
| Laravel, Symfony | their patterns in routes, validation rules and constraints, checked through PHPStan and Psalm | packages of their own |
| Psalm | a plugin: invalid patterns, ReDoS, lint, `preg_*()` calls, Laravel and Symfony, types of groups | yes |
| Rector | optimizing patterns, plain text to `str_replace()` and `explode()` | yes |
| Other languages | JavaScript, Python, Go and Rust, checked in each engine; what is not the same is refused | JavaScript, HTML, Python, Go and Rust, checked in each engine, with the losses reported |
| Language server | findings in place, a pattern in words with examples, fixes proven to match the same, completion | findings, hover, fixes, completion |
| MCP server for coding agents | checking, running, comparing with proof, examples, explaining, formatting, simplifying, writing for JavaScript, Python, Go and Rust, and from JavaScript | validating, explaining, formatting, transpiling, ReDoS; a release candidate |

### The same patterns in other languages

The 671 patterns written by both for each language and run there, on strings each pattern matches and near misses. PHPRegex is its repository on 22 December 2026, told it writes for Python 3.13 and the newest `regex` crate.

| Patterns written | This library | PHPRegex |
|---|---:|---:|
| JavaScript | **657** | 591 |
| Python | **658** | 587 |
| Go | **595** | 551 |
| Rust | **596** | 552 |

What either wrote gives the matches of PCRE, but for one thing in Go and Rust: a string that ends with a line break, which `$` without `D` lets through and those languages cannot say. This library keeps the match, and the match takes the line break with it; PHPRegex writes `$`, which does not match there: 143 of its patterns. Each says so beside the pattern.

### ReDoS in real projects

The patterns given to `preg_*()` and other calls in 27 open-source projects, Symfony, Laravel, WordPress, Drupal and Moodle among them: 10,403 different ones. An input counts when `preg_match()` gives up on it, as PHP runs it or without the JIT.

| | This library | PHPRegex |
|---|---:|---:|
| Reported with an input | 600 | 683 |
| PCRE gives up on the input | **600** | 503 |

490 patterns are in both. PHPRegex, its repository on 22 December 2026, reads the pattern alone here, as it does unless told otherwise; its inputs were tried with up to 4,096 repeats, and some of the others can need more. The scripts are in [benchmarks/redos](https://github.com/EugeneErg/RegularExpression/tree/main/benchmarks/redos).

PHPRegex has more rules about what a pattern costs and what PCRE's JIT does with it. This library reads patterns to make strings from them and proves its reading against PCRE match by match; its ReDoS check reports only what PCRE confirms.

## When to pick something else

- **You only want `preg_*` that cannot fail silently**: composer/pcre.
- **You build many patterns from user input in different ways**: T-Regx.
- **Your formats are simple and Faker is already there**: `regexify()` covers classes and quantifiers — and 170 of the 671 patterns above as a whole.
- **You need a library with years of use**: every one above has more users than this one.
