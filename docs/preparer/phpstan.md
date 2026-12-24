# PHPStan

A described table is typed for [PHPStan](https://phpstan.org/) as well. Include the extension, or let [the installer](https://phpstan.org/user-guide/extension-library#installing-extensions) do it:

```yaml
includes:
    - vendor/eugeneerg/preparer/extension.neon
```

It finds, without running anything:

<!-- not run -->
```php
$users->emial;                       // Access to an undefined property … $emial
$users->email->plus(1);              // Call to an undefined method StringType::plus()
$users->id->equals(null);            // null given
$q->from($paid->select([…]));        // a list where rows are wanted
$q->select([…]);                     // on a separate line: its result is thrown away
```

`$users->id` is `NumericType`, `$users->email` is `StringType`, and an editor that understands PHPDoc completes their methods.

## Values in a string

The rule `preparer.rawInterpolation` allows only the objects of the library inside a string:

<!-- not run -->
```php
Sql::select("SELECT id FROM users WHERE name = '$name'");
```
```text
Only Preparer objects may be interpolated into Sql::select(), not string: pass a value as a :name binding or {$q($value)}.
```

PHP has put the variable into the text before the library sees it, so nothing at run time can tell it from the query. This rule is the guard: keep it on wherever queries are written as strings.
