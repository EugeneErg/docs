# Analysing patterns

Each analysis is a class that takes the pattern: `Explain\Explainer`, `Pcre\Requirements`, `ReDoS\Detector`,
`Lint\Linter` and `Optimize\Optimizer`, all under `EugeneErg\RegularExpression\`. Since 3.0 none of them is a
method of `RegularExpression`.

## In plain words

```php
(new Explainer())->explain(RegularExpression::fromPattern('/^(?<y>\d{4})-(\d\d)$/m'));
```

```
- the start of a line
- group 1 "y":
  - a digit — 4 times
- "-"
- group 2:
  - a digit — 2 times
- the end of a line
```

One part per line, nested as the pattern is. The `m` and `s` modes, including those switched inside the pattern, change what `^`, `$` and `.` are said to be; Unicode properties get their names, bytes that are not printable are escaped.

## Laid out over lines

A long pattern with the `x` modifier, groups and branches one under another, in words beside them:

```php
use EugeneErg\RegularExpression\Format\Formatter;

echo (new Formatter(comments: true))->format(RegularExpression::fromPattern('/^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?!$)|$)){4}$/D'));
```

```
/
    ^                   # the start of the string
    (?:                 # group — 4 times
        (?:             # group
              25[0-5]   # "25", a character from "0"–"5"
            | 2[0-4]\d  # "2", a character from "0"–"4", a digit
            | 1?\d?\d   # "1" — optional, a digit — optional, a digit
        )
        (?:             # group
                \.
                (?!$)   # not followed by: the end of the string, or before a line break at its end
            | $         # the end of the string, or before a line break at its end
        )
    ){4}
    $                   # the end of the string, or before a line break at its end
/Dx
```

What is laid out is read again and has to give the same syntax tree, or the pattern is given back as it was. Its own comments are kept, and none are added to them. `vendor/bin/regex format '/…/' --comments` does the same, and an action in the editor.

## As a diagram

```php
use EugeneErg\RegularExpression\Diagram\Diagram;

file_put_contents('date.svg', (new Diagram())->svg(RegularExpression::fromPattern('/^(?<year>\d{4})-(\d\d)?$/D')));
```

![start, group 1 "year" of four digits, a hyphen, group 2 of two digits that may be left out, end](/regex/diagram.svg)

A string matches when it goes from the left end to the right; a way over a box leaves it out, a way back under it takes it again. It is one SVG file with no scripts, for a page, a README or a review, dark where the reader's system is. `vendor/bin/regex diagram '/…/' > pattern.svg` draws it from the command line, and the [playground](/regex/playground) as you write.

## ReDoS

```php
$found = (new Detector())->find(RegularExpression::fromPattern('/^(a+)+$/'));

$found[0]->kind;     // "exponential", or "polynomial": as a power of the length
$found[0]->shortest; // 20: the bytes of the shortest input that is too much
$found[0]->isLikely(); // true: not more than 1,000
$found[0]->jit;      // true: also with PCRE's JIT, which PHP has on where it can
$found[0]->part;     // "(a+)+"
$found[0]->reason;   // "it repeats a part that repeats itself: …"
$found[0]->attack;   // "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa!"
$found[0]->fix;      // "(a+)++"
```

Every repeat that could backtrack without end gets inputs built to make it do so — a piece that it and a repeat after it can share, many times, then what neither takes — and PCRE runs them, without its JIT and with the default backtrack limit; then longer ones with the JIT. Only a repeat on which PCRE gives up is reported, so a report is never a false alarm and its `attack` is the proof. An empty list is not a proof of safety. The search stops after `find($regex, seconds: 5.0)`.

The linter, [`regex scan`](#a-whole-codebase) and the analysers warn when a text of 1,000 bytes or less is enough. A pattern such as `^(.+)\[(.+)\]$` takes 1,500 and more and is a note: PHP gives up on such a text in milliseconds, and `preg_match()` returns `false`.

## PCRE versions

PHP builds bring different PCRE2 releases; a pattern written on one may not compile, or mean something else, on another.

```php
$pattern = RegularExpression::fromPattern('/(*pla:a)(?<n>a){2,}+\g<n>/');

(new Requirements())->of($pattern);
// ['alphabetic assertion names: (*pla:…), (*atomic:…)' => '10.33']
(new Requirements())->minimum($pattern);   // "10.33"
```

The syntax a release brought, from 10.23 to 10.47, the newest first; `minimum()` is `"10.30"` for a pattern that needs nothing newer. It is checked against a real PCRE2 10.42 on the PCRE2 test suite, both ways: each pattern it says needs a release after 10.42 is one 10.42 refuses to compile, and each pattern 10.42 refuses is one it says needs a later release.

### The versions a project runs on

```bash
vendor/bin/regex scan src --php='>=8.1'   # --php alone: the versions composer.json here requires
```

tells what of a pattern some of these versions refuse, and what they read otherwise, by the PCRE2 each brings:

| PHP | 7.3 | 7.4, 8.0 | 8.1 | 8.2 | 8.3 | 8.4, 8.5 |
|---|---|---|---|---|---|---|
| PCRE2 | 10.32 | 10.35 | 10.39 | 10.40 | 10.42 | 10.44 |

`php: '>=8.1'` in the parameters of the PHPStan extension, `<php>` in the Psalm plugin and `php` in the options of the language server do the same. The PHP that runs the check must take the pattern itself, so run it on the newest; a PHP built with the system's library has that PCRE2.

## Lint

```php
foreach (Linter::default()->lint(RegularExpression::fromPattern('/^(?:jpe?g|png|gif)$|[A-z]+\.[jpg|png]/')) as $finding) {
    echo "$finding->severity $finding->rule: $finding->part → $finding->fix\n";
}
// warning class.suspiciousRange: A-z → A-Za-z
// warning class.alternation: [jpg|png] → (?:jpg|png)
```

Each `Finding` has the `rule`, a `severity`, a `message` in plain English, the `part` it is about and, when there is one, the `fix` to write instead.

| Severity | Rules |
|---|---|
| error | `unicode.multibyteWithoutU`: `[é]` or `é+` without `u` — PCRE reads the character as bytes |
| warning: never matches | `anchor.impossible` (`a^b`, `a\zb`, `a$b`), `anchor.impossibleBoundary` (`a\bb`), `backreference.unset` (`\1(a)`), `quantifier.possessiveImpossible` (`a*+a`), `lookaround.impossible` (`(?=a)b`), `alternation.unreachable` (`(?:dog\|dogs)` at the end) |
| warning | `anchor.alternation` (`^a\|b\|c$`), `class.suspiciousRange` (`[A-z]`), `class.alternation` (`[jpg\|png]`), `class.octalReference` (`[\1]`), `unicode.propertyWithoutU`, `quantifier.lazyAtEnd` (`a.+?`), `quantifier.emptyRepeat` (`(a*)*`), `quantifier.assertion` (`(?=a)+`), `alternation.dotNewline` (`(.\|\n)`), `alternation.duplicate`, `quantifier.zero` (`b{0}`), `redos`, `class.grapheme` (`[👨‍👩‍👧]`: one character to the eye, several to a class), `pcre.meaningChanges` (`a{,3}`: text before PCRE2 10.43, a repeat since), `dot.unescaped` (`/www.example.com/`, `/.php$/`), `class.numbers` (`[1-12]`: 1 or 2), `quantifier.asText` (`\d{1-3}`), `class.backspace` (`[\s\b]`), `unicode.codePointWithoutU` (`\x{e9}`: a byte, not é) |
| warning: by [proof](#compare) | `pattern.impossible` (`^(?=.*\d)[a-z]+$`: no string matches), `alternation.redundant` (`(?:[\w%]\|%[0-9A-F]{2})*`: the class takes the `%` already), `group.alwaysEmpty` (`^\w+(\d*)$`) |
| info | `class.digits` (`[0-9]`), `quantifier.mergeable` (`\d\d\d\d`, `aa*`), `alternation.characters` (`(?:a\|b)`), `alternation.empty` (`(?:ab\|)`), `group.redundant` (`(?:ab)c`), `group.empty`, `group.emptyCapture`, `class.duplicate` (`[a-z_\d0-9]`), `class.single` (`[.]`), `class.singleRange` (`[a-a]`), `quantifier.redundant` (`b{1}`), `modifier.unused` (`/\d+/i`), `modifier.redundant` (`(?i)` under `i`), `group.quantifiedCapture` (`(\d)+`), `literal.invisible`, `lookaround.redundant` (`(?!a)b`), `anchor.dollarNewline` (`^\d+$` lets `"1\n"` through), `literal.spaces` (two spaces in a row) |
| info: by [proof](#compare) | `quantifier.lazyToClass` (`".*?"` → `"[^"\n]*"`), `quantifier.uselessLazy` (`a+?b`), `lookaround.repeat` (`(?=.*\d.*)` → `(?=.*\d)`) |

50 rules in all. A rule speaks only when it is sure: `^\s+|\s+$` trims both ends and is left alone, `^` after a line break in `m` mode is fine, a lazy repeat in `U` mode is greedy, `[\w.+-]` is what it says. The rules are tried on the PCRE2 test suite and on 671 patterns from real code: a part said never to match changes nothing when it is replaced by `(*FAIL)`, and every simplification matches all the same.

`lint(reDoSSeconds: 0)` leaves the ReDoS search out.

## Optimize

```php
$o = Optimizer::default()->optimize(RegularExpression::fromPattern('/(?:[0-9][0-9][0-9][0-9])-(?:a|b)/i'));

$o->optimized;   // /\d{4}-[ab]/i
$o->changes;     // ['[0-9] becomes \d', '\d\d\d\d becomes \d{4}', '(?:\d{4}) becomes \d{4}', 'a|b becomes [ab]', …]
```

It makes the simplifications the linter reports, and drops a lazy repeat that ends the pattern, a branch written twice and modifiers that change nothing. Every set of rewrites is [proven](#compare) to give the same `$matches` for every string, and `$o->proven` says so. Where a pattern is beyond proof (a backreference, recursion), PCRE must match the same with both patterns on strings made from each of them, their near misses and strings containing a match.

## Compare

What holds of two patterns for every string there is, not for a sample, with the shortest string that refutes it:

```php
use EugeneErg\RegularExpression\Automata\Comparer;

$comparer = new Comparer();
$digits = RegularExpression::fromPattern('/^\d+$/');

$comparer->same($digits, RegularExpression::fromPattern('/^[0-9]+$/'))->holds;     // true: proven
$comparer->same($digits, RegularExpression::fromPattern('/^\d+$/D'))->subject;     // "0\n": not the same, and why
```

| | True when |
|---|---|
| `same($a, $b)` | both give the same `$matches`, groups included, in `preg_match()`, `preg_match_all()`, `preg_replace()` and `preg_split()`; `groups: false` compares the whole match only |
| `matchSame($a, $b)` | both find a match in the same strings, wherever it is |
| `includes($wide, $narrow)` | `$wide` finds a match in every string `$narrow` does |
| `disjoint($a, $b)` | no string has a match of both: two routes that never clash |

`holds` is `true`, `false`, or `null` when it cannot be told, with the `reason`: backreferences, recursion, conditions on groups, `\X`, `\K`, verbs such as `(*SKIP)`, groups captured in a lookaround, `u` on one side only, or too many states. Lookarounds, atomic groups, possessive and lazy repeats and the order of branches are covered. A `false` is confirmed by PCRE before it is given.

The engine is checked against PCRE itself on its own test suite and on 671 patterns from real code. Of those, 645 can be proven the same as their normalized form, in 3 ms at the median.

## PHPStan

With [phpstan/extension-installer](https://github.com/phpstan/extension-installer) the extension is on by itself; without it:

```neon
includes:
    - vendor/eugene-erg/regular-expression/extension.neon
```

For patterns made of constant strings — `new RegularExpression('…')`, `fromPattern('…')`, `literal('…')`, `->withModifiers('…')` — PHPStan then:

- reports a pattern that does not compile, with PCRE's message;
- reports `group('name')` of a group the pattern does not have;
- reports ReDoS, with the input that proves it;
- reports the errors and likely mistakes the linter finds, and with `lintSimplifications: true` what can be written plainer;
- knows the groups: `match()` returns a result whose `group('year')` is `string`, or `string|null` for a group that may not take part, and the callback of `replace()` gets the same type.

```neon
parameters:
    regularExpression:
        reDoS: false          # on by default
        reDoSSeconds: 1.0     # time for each pattern
        lint: false           # on by default
        lintSimplifications: true   # off by default
```

### preg_*() and other libraries

The constant patterns given to `preg_match()`, `preg_replace()` and the others, and to [other libraries](#a-whole-codebase), are checked too, for likely mistakes and ReDoS, and so are the references in a replacement:

```php
preg_match('/^[A-z]+$/', $name);              // the range A-z takes the punctuation between letters and digits too
preg_replace('/(\w+)/', '$10', $text);        // no group 10, it is replaced by nothing: write ${1}0
preg_replace('/(?<y>\d+)/', '${y}', $text);   // put in as it is written: a replacement takes groups by number only
preg_match('/^' . preg_quote($path) . '/', $x);   // a $path with a / breaks the pattern: write preg_quote($path, '/')
preg_match('/[0-9]*/', $code);                // matches every string, proven: the test tells nothing
preg_match('/^admin|root$/', $name);          // takes "administrator" and "chroot"
```

In `preg_*()` a pattern that does not compile is reported by PHPStan itself. Calls of your own are named: `calls: ['App\Str::matches#1']`, `#1` when the pattern is the second argument. `preg: false` switches this off.

### Laravel and Symfony

Frameworks keep patterns in plain strings. The extension knows where to look and checks them as its own — compiling, lint, ReDoS — without depending on either framework:

```php
Route::get('/code/{code}', …)->where('code', '[A-z]+');
// Laravel route where() for {code} [A-z]+: the range A-z takes the punctuation between letters and digits too …

$request->validate(['email' => 'required|regex:/^[jpg|png]$/D']);
// Laravel validation rule regex /^[jpg: Laravel splits the rules of a field at every |; … write the rules as an array.

#[Assert\Regex('/^(/')]
// Symfony Regex constraint /^(/: invalid regular expression: … missing closing parenthesis at offset 2.
```

| Framework | Where |
|---|---|
| Laravel | `where()` of a route, `Route::pattern()` and `patterns()`, the `regex:` and `not_regex:` rules — split at `\|` as Laravel splits a field's rules given as a string |
| Symfony | the `Regex` constraint, as an attribute or with `new`; the `requirements` of a route attribute |

A route's part is checked as the router compiles it: anchored, with `sDu`. `frameworks: false` switches this off.

## Psalm

The same checks — patterns that do not compile, ReDoS, the linter, the patterns given to `preg_*()` and other libraries, those of Laravel and Symfony — run in Psalm:

```bash
vendor/bin/psalm-plugin enable eugene-erg/regular-expression
```

```xml
<plugins>
    <pluginClass class="EugeneErg\RegularExpression\Psalm\Plugin">
        <reDoSSeconds>1.0</reDoSSeconds>
        <lintSimplifications>true</lintSimplifications>
    </pluginClass>
</plugins>
```

The settings are those of the PHPStan extension, all optional: `reDoS`, `reDoSSeconds`, `lint`, `lintSimplifications`, `preg`, `frameworks`. The issues are `InvalidRegularExpression`, `RegularExpressionReDoS`, `RegularExpressionLint` and `UnknownRegularExpressionGroup`.

The groups are typed as in PHPStan. For Psalm, `RegularExpression` and `MatchResult` take the pattern as a template, which `match()` and `matchAll()` carry on:

```php
$m = RegularExpression::fromPattern('/(?<user>\w+)@(?<tld>\.com)?/')->match($email);
// MatchResult<'/(?<user>\w+)@(?<tld>\.com)?/'>|null
$m?->group('user');   // string once $m is not null
$m?->group('tld');    // string|null
$m?->group('hots');   // UnknownRegularExpressionGroup
```

A plain `RegularExpression` in a signature still means any pattern. The callback of `replace()` gets the same type.

## Rector

```php
use EugeneErg\RegularExpression\Rector\LiteralPregToStringFunctionRector;
use EugeneErg\RegularExpression\Rector\OptimizeRegularExpressionRector;

return RectorConfig::configure()->withRules([
    OptimizeRegularExpressionRector::class,
    LiteralPregToStringFunctionRector::class,
]);
```

`OptimizeRegularExpressionRector` writes the literal patterns of `preg_*` calls, `fromPattern()` and `new RegularExpression()` as [`optimize()`](#optimize) does. On the source of Laravel 12 it changes 14 files:

```diff
-if (preg_match('/^[0-9]+\-[0-9]+$/', $range)) {
+if (preg_match('/^\d+-\d+$/', $range)) {
-return preg_replace('/[^0-9]/', '', $value);
+return preg_replace('/\D/', '', $value);
```

`LiteralPregToStringFunctionRector` takes the regular expression out of plain text: `preg_replace('/, /', '; ', $s)` becomes `str_replace(', ', '; ', $s)`, `/…/i` on ASCII `str_ireplace()`, `preg_split('/::/', $s)` `explode('::', $s)` — only where the result cannot differ: no `u`, a replacement without `$` or `\`, no limit, no flags.

## Command line

One pattern at a time, with no analyser:

```bash
vendor/bin/regex lint '/^[A-z]+$/'           # --all adds the notes, --json
vendor/bin/regex explain '/^(?<y>\d{4})$/'
vendor/bin/regex diagram '/a|b+/' > pattern.svg
vendor/bin/regex optimize '/[0-9][0-9]+/'
vendor/bin/regex format '/^(?:a+|b+)$/' --comments   # over lines, in words beside; --width=60
vendor/bin/regex compare '/^\d+$/' '/^\d+$/D'   # not the same: "0\n"; --no-groups
vendor/bin/regex generate '/[A-Z]{2}\d{3}/' --count=5 --seed=1   # --not, --containing, --min, --max
vendor/bin/regex redos '/^(a+)+$/'
vendor/bin/regex pcre '/(*pla:a)b/'
vendor/bin/regex transpile '/^\d+$/D' --to=go   # javascript, python, go or rust; --code
vendor/bin/regex lsp                         # the language server, see below
vendor/bin/regex mcp                         # the server for coding agents, see below
```

`-` reads the pattern from the input. The exit code is 1 when `lint` finds an error or a likely mistake, `redos` an input PCRE gives up on or `compare` a difference, and 2 for a pattern that does not compile or a comparison that cannot be decided.

### A whole codebase

```bash
vendor/bin/regex scan src config         # file:line: message [code]; vendor/ and dot directories are skipped
vendor/bin/regex scan . --exclude=tests      # but the directories and files of that name; also src/Legacy or *Test.php
vendor/bin/regex scan src --format=github   # annotations on the lines of a pull request
vendor/bin/regex scan src --call='App\Str::matches#1'   # a call of your own: the pattern is its second argument
```

reads the PHP files without running them and without an analyser; it needs `composer require --dev nikic/php-parser`. It finds the patterns given to

| | |
|---|---|
| PHP | `preg_*()`, `filter_var()` with `FILTER_VALIDATE_REGEXP`, `RegexIterator` |
| Wrappers | this library, composer/pcre, nette/utils, spatie/regex, thecodingmachine/safe |
| Laravel | `Str`, `Str::of()`, routes, validation rules |
| Symfony | strings, Finder, the `Regex` constraint, route requirements |
| Assertions | PHPUnit, Pest, webmozart/assert, beberlei/assert, Respect\Validation, eugene-erg/assert |

A pattern is read where it is kept: in the call, a constant of any file scanned, a private property never written, a variable written once, an array walked by `foreach`, and what is put together of these with `.`, `sprintf()` or `implode()`. Of `'/^' . preg_quote($name, '/') . '[A-z]/'` all is read but the name, shown as `…`: only what holds whatever it is is reported. The calls whose pattern is known only at run time are counted, and `--unread` lists them.

#### In CI

| `--format=` | For |
|---|---|
| `github` | annotations of GitHub Actions |
| `sarif` | GitHub's code scanning, and other services that take SARIF 2.1.0 |
| `gitlab` | Code Quality of GitLab |
| `checkstyle`, `junit` | Jenkins, reviewdog, test reports |
| `text`, `json` | people and scripts |

GitHub's code scanning keeps what was found and shows what a pull request adds:

```yaml
- run: vendor/bin/regex scan src --format=sarif > regex.sarif || true
- uses: github/codeql-action/upload-sarif@v4
  with: { sarif_file: regex.sarif }
```

In GitLab:

```yaml
regex:
  script: vendor/bin/regex scan src --format=gitlab > regex.json
  artifacts:
    when: always
    reports: { codequality: regex.json }
```

A project that has findings already keeps them, and is told of the new ones only:

```bash
vendor/bin/regex scan src --write-baseline=regex-baseline.json   # once; commit the file
vendor/bin/regex scan src --baseline=regex-baseline.json
```

The exit code is 1 for an error or a likely mistake, 2 when a file does not parse, 0 otherwise.

`// @regex-ignore` on the line, or the one above, leaves its findings out; `// @regex-ignore class.single, redos` leaves out these.

## In the editor

`vendor/bin/regex lsp` is a language server. An editor that speaks the Language Server Protocol shows, as you write PHP:

- the findings of the linter and ReDoS under the very characters they are about, patterns that do not compile, and replacements that name a group the pattern has not;
- on hover, the pattern in plain words, with strings it matches and strings it does not;
- quick fixes: those of the linter, "Simplify" where the shorter pattern is proven to match the same, and a long pattern laid out over lines;
- as you type, what may follow: escapes, Unicode properties, groups, the names of the pattern's own groups, modifiers, each with what it means.

It reads the patterns [`regex scan`](#a-whole-codebase) does. It needs `composer require --dev nikic/php-parser`.

In **PhpStorm** install the free plugin [LSP4IJ](https://plugins.jetbrains.com/plugin/23257-lsp4ij) and add a language server in its settings: the command `php $PROJECT_DIR$/vendor/bin/regex lsp`, and in *Mappings*, *File name patterns*, `*.php` with the language id `php`.

In **Neovim** 0.11 and later:

```lua
vim.lsp.config('regex', {
  cmd = { 'vendor/bin/regex', 'lsp' },
  filetypes = { 'php' },
  root_markers = { 'composer.json' },
})
vim.lsp.enable('regex')
```

Helix and Sublime Text, and the settings, are in the [README](https://github.com/EugeneErg/RegularExpression#in-the-editor). VS Code starts a language server only from an extension, and there is none for this one yet. An extension that starts any server, such as [Generic LSP Client](https://github.com/llllvvuu/vscode-glspc), takes the command `vendor/bin/regex lsp` for PHP files in its settings.

## For coding agents

`vendor/bin/regex mcp` is a server of the [Model Context Protocol](https://modelcontextprotocol.io): an agent that writes PHP asks it instead of guessing what a pattern does. In Claude Code, in the project:

```bash
claude mcp add --scope project regex -- php vendor/bin/regex mcp
```

Other clients take the same command in their configuration, with the full path if they do not start it in the project:

```json
{"mcpServers": {"regex": {"command": "php", "args": ["/path/to/project/vendor/bin/regex", "mcp"]}}}
```

| Tool | Answers |
|---|---|
| `regex_check` | does PHP compile it, likely mistakes with fixes, strings that make PCRE give up |
| `regex_test` | what it matches in the strings given, with groups and offsets |
| `regex_compare` | do two patterns match the same: [proven](#compare), or the shortest string that tells them apart |
| `regex_examples` | strings it matches and near misses |
| `regex_explain` | the pattern in plain English |
| `regex_simplify` | the same pattern shorter |
| `regex_transpile` | the pattern [for JavaScript, Python, Go or Rust](/regex/transpiling) |
| `regex_from_javascript` | a pattern of JavaScript, JSON Schema or OpenAPI for PHP |

The tools read no files, change nothing and use no network.

## In real code

The linter run on the 671 patterns of the [benchmark corpus](/regex/comparison) — Laravel, Symfony, Monolog and the libraries they bring — reports two likely mistakes and seven patterns PCRE gives up on for a text of 1,000 bytes or less; the notes are left out here.

- `symfony/string`, `WcswidthDataGenerator.php`: `/^([A-H\d]{4,})(?:\.\.([A-H\d]{4,}))? +; [W|F]/m` — the class `[W|F]` matches `W`, `F` and `|`; `(?:W|F)` or `[WF]` was meant.
- `laravel/framework`, `ApiInstallCommand.php`: `/\d{4}_\d{2}_\d{2}_\d{6}_create_personal_access_tokens_table.php/` — the dot before `php` is any character; no harm there.
- `symfony/routing` (`AttributeClassLoader`) and `symfony/error-handler` (`DebugClassLoader`): `/^(?:\\?[a-zA-Z_\x7f-\xff][a-zA-Z0-9_\x7f-\xff]*)+$/` — 20 letters and a character that is none are too much.
- `symfony/console`, `Helper/Table.php`: `/^<(\w+|(\w+=[\w,]+;?)*)>.+<\/(\w+|(\w+=\w+;?)*)?>$/` — 75 bytes.
- `symfony/finder`, `DateComparator.php`: `\s*(.+?)\s*$` — a run of spaces that ends in something else, on what a developer writes.

Each report comes with the input PCRE gives up on: none is a guess.
'''

