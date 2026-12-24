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
$q->from(new SelectQuery([…], $paid)); // a query where rows are wanted
```

`$users->id` is `NumericType`, `$users->email` is `StringType`, and an editor that understands PHPDoc completes their methods.

## Strings of SQL

A string is read before the program runs, by the same grammar, and the error is at its line:

<!-- not run -->
```php
Sql::select("SELECT u.nmae FROM {$users} u");
Sql::select("SELECT id FROM {$users} WHRE id = 1");
Sql::select("SELECT id FROM {$users} WHERE id = :id", ['ids' => 1]);
```
```text
Table "$users" has no column "nmae". Here: SELECT ▸u.nmae FROM {$users} u
Unexpected "i", expected NATURAL, OUTER, JOIN, WHERE, … Here: …CT id FROM {$users} WHRE ▸id = 1
Bindings not used in the string: ids. Here: ▸SELECT id FROM {$users} W…
```

The columns, the names of sources and the bindings are checked when PHPStan knows the table, `new Table(…, columns: […])`. Of `Table $users` without its columns, or of rows, only the words and the functions are. The identifier is `preparer.sql`.

PhpStorm shows these errors as you type when PHPStan is on in its settings, and colours the strings as SQL by itself.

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
