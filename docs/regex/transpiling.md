# Python, Go and Rust

A pattern checked in PHP is often needed in a service written in something else. Copied, it compiles more often than it means the same. This library writes it for the other engine, so that it finds the same matches, at the same places, with the same groups:

```php
use EugeneErg\RegularExpression\RegularExpression;
use EugeneErg\RegularExpression\Transpile\{Dialect, Transpiler};

$regex = RegularExpression::fromPattern('/^(?<id>\d++)-\w+$/D');
$transpiler = new Transpiler();

$transpiler->transpile($regex, Dialect::Python)->code;   // re.compile(r'^(?P<id>(?>[0-9]+))-[0-9A-Z_a-z]+\Z')
$transpiler->transpile($regex, Dialect::Go)->code;       // regexp.MustCompile(`^(?P<id>\d+)-\w+\z`)
$transpiler->transpile($regex, Dialect::Rust)->code;     // Regex::new(r"^(?P<id>[0-9]+)-[0-9A-Z_a-z]+\z").unwrap()
```

`pattern` is the pattern alone, and `notes` says what to know before using it, such as the version of Python it needs. From the command line:

```bash
vendor/bin/regex transpile '/^\d++$/D' --to=go --code   # javascript, python, go or rust
```

For JavaScript and JSON Schema there is a [page of its own](/regex/ecmascript), with the way back to PHP.

## Why not copy the pattern

| PCRE in PHP | Elsewhere | Written as |
|---|---|---|
| `\d`, `\w`, `\s` are ASCII without `u` | Unicode in Python and Rust | `[0-9]`, `[0-9A-Z_a-z]` |
| … and Unicode with it | ASCII in Go | `\p{Nd}`, `[\p{L}\p{N}_]` |
| `$` lets a final line break through | not in Go and Rust | `\n?\z` |
| `$` with `D`, `\z` | `$` in Python lets it through | `\Z` |
| `\Z` lets a final line break through | the very end in Python | `$` |
| `\b` is of ASCII words without `u` | of Unicode ones in Python and Rust | `(?a:\b)`, `(?-u:\b)` |
| `\p{Lu}` | Python's `re` has none | the ranges |
| `(?<=a\|bc)` | Python takes one width | `(?=(?<=a)\|(?<=bc))` |

## What has no equivalent

It is refused, all of it at once, with the place and the reason, as an `UntranslatableException`:

```php
use EugeneErg\RegularExpression\Ecma262\UntranslatableException;

try {
    $transpiler->transpile(RegularExpression::fromPattern('/(["\']).*?\1(?!x)/'), Dialect::Go);
} catch (UntranslatableException $exception) {
    foreach ($exception->issues as $issue) {
        echo "$issue->offset $issue->construct: $issue->reason\n";
    }
}
// 9 \1: Go has no backreferences
// 11 (?!x): Go has no lookarounds
```

- **Python** has nearly all of PCRE, but no recursion, no verbs, no `\G` and no `\K`.
- **Go and Rust** never backtrack, and have no lookarounds and no backreferences. They have no atomic groups and possessive repeats either, but most of those are there for speed: `\d++$` is written `\d+` where that is [proven](/regex/analysing#compare) to match the same, and refused where it is not, as in `a++ab`.

Of the 671 patterns from [real code](/regex/comparison), 658 can be written for Python, 596 for Rust and 595 for Go.

## Without u

PHP reads the bytes of a pattern without `u`, so `.` takes a part of `é`. The other languages read characters, and so does the pattern written: `.` takes a character, `\d`, `\w` and `\s` stay ASCII. `$transpilation->assumedUtf8` tells it was so, and `new Transpiler(assumeUtf8: false)` refuses it instead.

## How it is checked

The patterns of the PCRE2 test suite and of real code are written for each language and run there, in Python, in Go and in Rust, on the subjects of the suite and on generated strings. The matches, their places and all groups are the same as PCRE's. Two differences are known and said in `notes`: where `$` lets a line break through in Go and Rust, the match takes it; and Rust accepts patterns up to a size that long repeats of Unicode classes pass, which `RegexBuilder::size_limit()` raises.
