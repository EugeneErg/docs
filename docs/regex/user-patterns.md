# Patterns from users

A filter in an admin panel, a rule of an alert, a search with "use a regular expression": somebody types a pattern and the application runs it. It may be mistaken, and it may be made to keep the server busy. `PatternGuard` takes it, or says what is wrong:

```php
use EugeneErg\RegularExpression\Guard\PatternGuard;
use EugeneErg\RegularExpression\Guard\RejectedPatternException;

$guard = new PatternGuard(delimited: false, modifiers: 'iu', maxLength: 200);

try {
    $regex = $guard->accept($filter);
    $found = array_filter($names, $regex->matches(...));
} catch (RejectedPatternException $exception) {
    echo $exception->getMessage();
    // The pattern can take too long on some texts because of (a+)+; (a+)++ avoids it.
}
```

`check()` gives the `Rejection` instead of throwing it, or `null`. Its `reason` is stable, to decide on and to translate by:

| Reason | |
|---|---|
| `Blank`, `TooLong`, `Encoding` | nothing written, longer than `maxLength` (500 by default), not UTF-8 |
| `Invalid` | PCRE does not compile it; the message says why and where |
| `Modifier` | a modifier that is not among those allowed |
| `Construct` | recursion, a verb, a callout, a start option or `\C`; `advanced: true` takes them |
| `ReDoS` | PCRE gives up on a text of `textLength` bytes, 1,000 if not said: as long as those you match |

With `delimited: false` the pattern is written without delimiters, as people expect in a form, and gets the `modifiers`.

## Symfony

```php
use EugeneErg\RegularExpression\Symfony\ValidPattern;

final class AlertForm
{
    #[ValidPattern(delimited: false, maxLength: 200)]
    public string $filter = '';
}
```

The settings are those of the guard. `message` replaces the message: `{{ reason }}` in it is the guard's, `{{ code }}` the reason, as `redos`.

## Laravel

```php
use EugeneErg\RegularExpression\Guard\PatternGuard;
use EugeneErg\RegularExpression\Laravel\ValidPattern;

$request->validate([
    'filter' => ['required', new ValidPattern(new PatternGuard(delimited: false))],
]);
```

`new ValidPattern(translated: true)` takes the messages from your `validation.pattern.redos`, `validation.pattern.invalid` and so on, with `:part` for the part of the pattern.

## Without the JIT

The pattern `accept()` gives starts with `(*NO_JIT)`: PCRE matches it without compiling it to machine code. Errors in its JIT let a pattern made for them write past PCRE's memory — one in every release before PCRE2 10.49, and PHP brings 10.44 or older. Whoever submits a pattern could be the one to make it. `new PatternGuard(jit: true)` keeps the JIT, for patterns of people you trust; long texts are matched faster with it.

A validation rule only checks the text of the pattern: use the pattern `accept()` gives, not the text in `preg_match()`.

## What it does not promise

No check finds every slow pattern. Keep PCRE's limits (`pcre.backtrack_limit`), match texts of a bounded length, and match with `$regex->matches()`: where PCRE gives up it throws, while `preg_match()` returns `false`, which reads as "no match".
