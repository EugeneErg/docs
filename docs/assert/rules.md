# Rules

Every rule is built by a static method of `EugeneErg\Assert\Assert`. The first argument is the subject; the other arguments can be literals or [expressions](/assert/operands) too.

Each rule below, except the logic ones, also exists as a [chain](/assert/chains) method without the subject: `Assert::key('x')->lessThan(5)`.

## Logic

| Rule | Holds when |
|---|---|
| `all($a, $b, ...)` | every rule holds; all failures are reported |
| `any($a, $b, ...)` | at least one rule holds |
| `not($rule)` | the rule does not hold ([details](/assert/negation)) |
| `each($ref, $rule)` | the rule holds for every element |
| `some($ref, $rule)` | the rule holds for at least one element |
| `when($if, $then, $else = null)` | `$then` holds if `$if` does, `$else` otherwise ([details](/assert/conditions)) |
| `optional($ref, $rule)` | the key is missing, or the rule holds |

```php
Assert::any(Assert::isNull(Assert::value()), Assert::isInt(Assert::value()))->violations('x');
// value must be of type null, string given or value must be of type int, string given

Assert::some(Assert::ref('roles'), Assert::equal(Assert::value(), 'admin'))->violations(['roles' => ['user', 'guest']]);
// roles[0] must be identical to "admin" or roles[1] must be identical to "admin"
```

## Presence and types

| Rule | Message |
|---|---|
| `exists($ref)` | `id must exist` |
| `keys($ref, required: [...], optional: [...], extra: false)` | `user.id must exist`, `user.x must not exist` |
| `type($x, 'int\|string')` | `value must be of type int\|string, float given` |
| `isString`, `isInt`, `isFloat`, `isBool`, `isNull`, `isArray`, `isList`, `isObject`, `isIterable`, `isCallable`, `isNumeric` | `value must be of type string, int given` |
| `instanceOf($x, Countable::class)` | `value must be of type Countable, stdClass given` |
| `isA($x, $class, allowString: false)` | `value must be a "Countable"` |
| `isSubclassOf($x, $class, allowString: false)` | `value must be a subclass of "Exception"` |

Type names follow `get_debug_type()`: `int`, `float`, `string`, `bool`, `array`, `list`, `null`, `object`, `iterable`, `callable`, `numeric`, `scalar`, `mixed`, or a class, interface or enum. An unknown name throws `InvalidArgumentException` when the rule is built, not when it runs.

`array` takes an object of JSON too, as `json_decode()` makes an array of both. `list` takes only the keys 0, 1, 2 and on. On a class it is `#[A\Type('list')] public array $tags`.

`isA` and `isSubclassOf` accept a class name given as a string only with `allowString: true`, as PHP's `is_a()` does.

## Values

| Rule | Message |
|---|---|
| `equal($x, $expected, strict: true)` | `value must be identical to 1` (`be equal to` when not strict) |
| `in($x, ['draft', 'published'], strict: true)` | `status must be one of ["draft", "published"]` |
| `empty($x)` | `value must be empty` (empty as PHP's `empty()` sees it) |
| `callback($x, fn (mixed $v): bool => ..., 'be even')` | `n must be even` |

## Comparison

| Rule | Message |
|---|---|
| `lessThan($x, $limit)` | `value must be less than 5` |
| `lessThanOrEqual($x, $limit)` | `value must be less than or equal to 5` |
| `greaterThan($x, $limit)` | `value must be greater than 5` |
| `greaterThanOrEqual($x, $limit)` | `value must be greater than or equal to 5` |
| `between($x, $from, $to, fromInclusive: true, toInclusive: true)` | `qty must be greater than or equal to 1 and less than or equal to 10` |

Comparison is strict about kinds: numbers with numbers, strings with strings, dates (`DateTimeInterface`) with dates. A mix is reported as [invalid](/assert/violations#codes) rather than compared the PHP way:

```php
Assert::lessThan(Assert::ref('qty'), 10)->violations(['qty' => '5']);
// qty must be of type int|float to compare with 10, string given
```

Cast or check `isNumeric` first if your input comes as strings.

## Keys

`keys()` checks which keys an array or an object has. Each missing required key is reported as `exists` with the path of that key, and each key that is neither required nor optional as a negated `exists`:

```php
Assert::key('user')->keys(required: ['id', 'email'], optional: ['name'])->violations(['user' => ['name' => 'a', 'x' => 1]]);
// user.id must exist
// user.email must exist
// user.x must not exist
```

With `extra: true`, other keys are allowed and only the required ones are checked. It works with arrays, `Traversable` objects and the public properties of plain objects; `"1"` and `1` are the same key.

`eachKey()` checks every key by a rule, `Assert::value()` being the key; a violation lies at the path of its element:

```php
Assert::eachKey(Assert::ref('roles'), Assert::isString(Assert::value()))->violations(['roles' => [7 => 'x']]);
// roles[7] must be of type string, int given
```

## Strings

| Rule | Message |
|---|---|
| `regex($x, '/^a/')` | `value must match "/^a/"` |
| `isRegex($x)` | `value must be a valid regular expression` |

| `startsWith($x, 'ab')`, `endsWith`, `contains` | `value must start with "ab"` |
| `alpha($x, unicode: false)` | `value must contain only letters` |
| `alphanumeric($x, unicode: false)` | `value must contain only letters and digits` |
| `digits($x)` | `value must contain only digits` |
| `lowercase($x)`, `uppercase($x)` | `value must be lowercase` |
| `blank($x)` | `value must be blank` |
| `encoding($x, 'UTF-8')` | `value must be text in UTF-8` |
| `slug($x)` | `value must be a slug` |
| `hexColor($x)` | `value must be a hexadecimal color` |
| `semver($x)` | `value must be a semantic version` |

A broken pattern in `regex` is reported, not thrown: `"/^a" must be a valid regular expression (No ending delimiter '/' found)`.

- The other string of `startsWith`, `endsWith` and `contains` may come from the data: `startsWith(Assert::ref('code'), Assert::ref('prefix'))`.
- `alpha` and `alphanumeric` take ASCII; with `unicode: true`, letters of any alphabet with their marks, and digits of any script. `digits` is always 0-9: it checks a string of digits, not a number.
- `lowercase` and `uppercase` look at every alphabet: `"ёж-1"` is lowercase. `blank` is empty or white space of any kind; `Assert::not(Assert::blank($x))` is "has text".
- `encoding` takes the names mbstring knows: `ASCII`, `Windows-1251`. JSON is always in UTF-8, while a form or a file of CSV may be in anything.
- `slug`: lowercase ASCII words joined by single hyphens. `hexColor`: `#fff`, `#ffff`, `#ffffff`, `#ffffffff`. `semver`: Semantic Versioning 2.0, no `v` in front.

## Numbers and arrays

| Rule | Message |
|---|---|
| `positive($x)`, `negative($x)` | `value must be greater than 0` |
| `multipleOf($x, 0.5)` | `value must be a multiple of 0.5` |
| `unique($x)` | `value must contain no duplicates` |

- `positive` and `negative` are `greaterThan($x, 0)` and `lessThan($x, 0)`, with their codes and messages.
- `multipleOf` divides integers exactly; for floats the quotient must be whole to 9 decimal places, so `0.3` is a multiple of `0.1`. The divisor must be greater than 0.
- `unique` compares items strictly: `1`, `1.0` and `"1"` differ. Scalars are told apart in one pass.

## Files

A file is an `SplFileInfo` (an uploaded file of Symfony or Laravel is one) or an uploaded file of PSR-7; anything else is `value must be a file, string given`.

| Rule | Message |
|---|---|
| `lessThanOrEqual(fileSize($x), 5_000_000)` | `size of avatar must be less than or equal to 5000000` |
| `between(imageWidth($x), 200, 4000)`, `imageHeight` | `width of avatar must be greater than or equal to 200 and less than or equal to 4000` |
| `mimeType($x, ['image/*', 'application/pdf'])` | `avatar must be a file of type image/*, application/pdf` |
| `extension($x, ['jpg', 'png'])` | `avatar must be a file with the extension jpg, png` |

- `mimeType` tells the type by the content (ext-fileinfo), not by the name or by what the client said; `image/*` takes every image.
- `imageWidth` and `imageHeight` are in pixels, by the content, of the formats `getimagesize()` reads: not of SVG. Anything else is `avatar must be an image`.
- `extension` reads the name the file was sent with, not the temporary path; case does not matter. An uploaded file of PSR-7 tells it (`getClientFilename()`). Assert knows no framework: an uploaded file of Symfony or Laravel is named by its adapter, which adds a reader to `FileNames` once installed; anything else of your own the same way:

```php
FileNames::add(fn (SplFileInfo $file): ?string => $file instanceof MyUpload ? $file->originalName() : null);
```
- As attributes: `#[A\FileSize(max: 5_000_000)]`, `#[A\ImageSize(minWidth: 200, maxWidth: 4000)]`, `#[A\MimeType('image/*')]`, `#[A\Extension('jpg', 'png')]`.

## Formats

| Rule | Message |
|---|---|
| `email($x, unicode: false)` | `value must be an email address` |
| `uuid($x)` | `value must be a UUID` |
| `url($x, schemes: ['http', 'https'])` | `value must be a URL (http, https)` |
| `dateFormat($x, 'Y-m-d')` | `value must be a date in the format Y-m-d` |
| `ip($x, version: null)` | `value must be an IP address` (`an IPv4 address` with `4`) |
| `cidr($x, version: null)` | `value must be a range of IP addresses (CIDR)` |
| `hostname($x)` | `value must be a host name` |
| `uri($x)`, `uriReference($x)` | `value must be a URI` |
| `date($x)`, `dateTime($x)`, `time($x)` | `value must be a date (YYYY-MM-DD)` |
| `duration($x)` | `value must be a duration (ISO 8601)` |
| `jsonPointer($x)` | `value must be a JSON pointer` |
| `json($x)` | `value must be valid JSON` |
| `base64($x)` | `value must be base64` |
| `ulid($x)` | `value must be a ULID` |
| `macAddress($x)` | `value must be a MAC address` |
| `timezone($x)` | `value must be a time zone` |

The formats of JSON Schema (`ip`, `hostname`, `uri`, `uriReference`, `date`, `dateTime`, `time`, `duration`, `jsonPointer`, `uuid`, `email`) are tested against the official [JSON-Schema-Test-Suite](https://github.com/json-schema-org/JSON-Schema-Test-Suite). Two known differences: `hostname` does not decode punycode labels (`xn--...`), and `email` follows PHP's `filter_var()`.

- `email` uses PHP's `FILTER_VALIDATE_EMAIL`. With `unicode: true` it also accepts non-ASCII characters before the `@`.
- `uuid` takes the canonical 8-4-4-4-12 form of any version, in any case.
- `url` needs an absolute URL with one of the schemes.
- `dateFormat` needs the date written exactly in the format: `2026-02-30` and `2026-2-3` are not `Y-m-d` dates.
- `cidr` is an address and the bits of its network, `10.0.0.0/8`, `2001:db8::/32`; bits set after those are let by.
- `uri` takes any scheme (`urn:`, `mailto:`), unlike `url`; `uriReference` also takes relative references and `""`.
- `date`, `dateTime` and `time` follow RFC 3339: the offset is required, a leap second only at 23:59:60 UTC.
- `timezone` takes the names of the IANA database PHP knows (`Europe/Moscow`, `UTC`), not offsets.

## Codes and check digits

| Rule | Message |
|---|---|
| `countryCode($x)` | `value must be a country code (ISO 3166-1 alpha-2)` |
| `currencyCode($x)` | `value must be a currency code (ISO 4217)` |
| `languageCode($x)` | `value must be a language code (ISO 639-1)` |
| `iban($x)` | `value must be an IBAN` |
| `bic($x)` | `value must be a BIC` |
| `luhn($x)` | `value must have a valid Luhn check digit` |
| `isbn($x, type: null)` | `value must be an ISBN` (`an ISBN-13` with `13`) |

- Countries are two capital letters (`RU`), currencies three (`RUB`), languages two lowercase letters (`ru`). The lists ship with the package: no `ext-intl` needed.
- `iban` takes the electronic form, without spaces: a country of the IBAN registry, the account number in that country's format, mod-97 check digits.
- `bic` takes 8 or 11 capital characters with a country of ISO 3166-1 inside. Whether the bank is there only the register tells.
- `luhn` checks numbers of cards and IMEIs: digits only, the last one the check digit.
- `isbn` takes ISBN-10 and ISBN-13, with or without hyphens between digits.

A value that is not a string is reported as [`invalid`](/assert/violations#codes).
