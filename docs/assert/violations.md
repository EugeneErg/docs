# Violations

`violations()` returns a list of `EugeneErg\Assert\Violation`, and `ValidationException::$violations` holds the same list:

```php
$violation = Assert::between(Assert::ref('qty'), 1, 10)->violations(['qty' => 11])[0];

$violation->code;        // "between"
$violation->path;        // ["qty"]
$violation->message;     // "qty must be greater than or equal to 1 and less than or equal to 10"
$violation->parameters;  // ["value" => 11, "from" => 1, "to" => 10, "fromInclusive" => true, "toInclusive" => true]
$violation->negated;     // false
```

- **`path`** is where the subject lies in the data: string and int keys, empty for the root or a literal.
- **`parameters`** hold the value of every operand under its name (`value`, `limit`, `from`, `to`, `expected`, `choices`, `class`, `pattern`) and the options of the rule (`strict`, `allowString`, `type`, ...).
- **`negated`** is `true` when the rule failed under `not()`.

## Codes

| Code | Means |
|---|---|
| the rule's name: `lessThan`, `between`, `type`, `exists`, `in`, ... | the rule did not hold |
| `invalid` | an operand cannot be checked by this rule at all: wrong type, unknown class, broken pattern. `parameters` has the `value` and the `rule` it was for. Never negated |
| `any` | no alternative held; `alternatives` lists the violations of each alternative. What is wrong in every one of them is a violation of its own, told once; when the list would be longer than 10 000 characters, only the alternative with the least wrong is told |
| `some` | the iterable had no elements, so none could match |

```php
$violation = Assert::lessThan(Assert::ref('qty'), 10)->violations(['qty' => '5'])[0];

$violation->code;        // "invalid"
$violation->parameters;  // ["value" => "5", "rule" => "lessThan"]
```

## The exception

`assert()` throws `ValidationException` with all the violations. Its message is their messages, one per line, unless you pass your own:

```php
try {
    $rule->assert($data, 'The order is invalid.');
} catch (ValidationException $exception) {
    $exception->getMessage();  // "The order is invalid."
    $exception->violations;    // non-empty-list<Violation>
}
```

### An exception of your own

A closure in place of the message makes the exception from the violations, only when the rule fails. PHPStan then expects that exception in `@throws`, not `ValidationException`:

```php
$rule->assert($data, static fn (array $violations) => new OrderRejected($violations));
```

The [adapters](./frameworks) use it to throw the exceptions of Laravel and Symfony.

## An API response

The path and code are enough to build the usual error format:

```php
$errors = array_map(
    static fn (Violation $violation): array => [
        'field' => implode('.', $violation->path),
        'code' => $violation->code,
        'message' => $violation->message,
    ],
    $rule->violations($request->toArray()),
);
```

## Messages in other languages

Each violation keeps its message as an English template and its arguments:

```php
$violation->message;    // "qty must be less than 5"
$violation->template;   // "{subject} must be less than {limit}"
$violation->arguments;  // ["subject" => "qty", "value" => "qty", "limit" => "5"]
```

A translation works on the template, so a single translation covers every value. A message formatter (`Messages\MessageFormatter`) turns a violation into text in a language.

### Translations written by hand

```php
use EugeneErg\Assert\Messages\DictionaryFormatter;

$formatter = new DictionaryFormatter(['ru' => [
    '{subject} must be less than {limit}' => '{subject} должно быть меньше {limit}',
    '{subject} must be of type {expected}, {given} given' => '{subject} должно быть типа {expected}, а не {given}',
    '{left} or {right}' => '{left} или {right}',
    '{left} and {right}' => '{left} и {right}',
]]);

$formatter->formatAll($rule->violations($data), 'ru');
// ["qty должно быть меньше 5", "name должно быть типа string, а не int"]
```

A template without a translation stays English. A violation with alternatives (`any`) is put together from its translated parts with the `{left} or {right}` and `{left} and {right}` templates.

### Machine translation

To translate with a service, extend `Messages\TemplateFormatter` and translate the template in `translate()`. [eugene-erg/assert-icu-i18n-translator](/assert/packages/icu-i18n-translator), the bridge to the [ICU i18n translator](/icu-i18n/), does this. It translates each template once per language and keeps the translation in its storage.

### The templates

| Template | Used by |
|---|---|
| `{subject} must be of type {expected}, {given} given` | type rules, and any operand of the wrong type |
| `{subject} must be of type {expected} to compare with {other}, {given} given` | comparisons of different kinds |
| `{subject} must exist`, `{subject} must not exist` | `exists`, `keys` |
| `{subject} must contain at least one element` | `some`, `not(each)` |
| `{subject} must be less than {limit}` and the like | each rule; the [rules](/assert/rules) list their messages |

Under `not()`, `must` becomes `must not`.

### Names of fields

By default a message names a value by its path, `items[1].qty`. Give the paths names in English: they are translated like templates.

```php
$formatter = $formatter->withNames([
    'items.*.qty' => 'quantity',  // "*" stands for any one key
    'max' => 'maximum',
]);
// with 'quantity' => 'количество' and 'maximum' => 'максимум' in the dictionary:
// "количество должно быть не больше максимум"
```

The first pattern that matches the whole path wins. The subject lies at the `path` of the violation, and `paths` keeps where any other referenced operand lies, so the limit `Assert::ref('max')` gets its name too.

### An example of a pattern

A pattern means little to the person who typed the value. With [eugene-erg/regular-expression](/regex/) installed (Assert suggests it but does not require it), a template of `regex()` may use `{example}`, the simplest string the pattern matches:

```php
$formatter = new DictionaryFormatter([
    'en' => ['{subject} must match {pattern}' => '{subject} must look like {example}'],
]);
// Assert::key('sku')->regex('/^[A-Z]{3}-\d{4}$/'): "sku must look like AAA-0000"
```

`{example}` is empty when there is no example: the library is not installed, the rule is negated, or nothing matches the pattern. The English template stays `match {pattern}`. Whether to show an example is your choice, since "AAA-0000" passes a pattern of currency codes and is not one.

## Watching the checks

An `Observer` is told of every check in the application, whoever makes it. For example, a log of what clients send wrong:

```php
use EugeneErg\Assert\{Assert, Check, Observer};

final class Refused implements Observer
{
    public function __construct(private LoggerInterface $log) {}

    public function checked(Check $check): void   // rule, data, violations, milliseconds
    {
        if ($check->violations !== []) {
            $this->log->info('Refused', ['violations' => $check->violations, 'ms' => $check->milliseconds]);
        }
    }
}

$before = Assert::observe(new Refused($log));     // null stops it
```

It is told before the exception is thrown. A check made within another is a part of it. There is one observer for the process, and `observe()` gives back the one before, so that yours can tell it too. `Compiled::closure()` is not observed: it is the check with nothing around it.

The [panel of the profiler](./symfony#the-profiler) of Symfony is made this way.
