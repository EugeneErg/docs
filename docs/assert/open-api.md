# OpenAPI

The rules already say what the document has to say: which fields there are, their types, their limits. `eugene-erg/assert-open-api` writes one from the other, in both directions.

```bash
composer require eugene-erg/assert-open-api
```

Which direction you need depends on what comes first:

- **The code is first.** You write classes and controllers; the document is made of them. Start with [a document of the routes](#a-document-of-the-routes), or with [one schema](#one-schema) if your framework has no package here.
- **The document is first.** Somebody gives you `openapi.json`; the classes and the rules are made of it. Go to [From a document to the code](#from-a-document-to-the-code).

It stands on [eugene-erg/open-api](/open-api/), whose objects the schemas are, and on [eugene-erg/regular-expression](/regex/), which rewrites PHP patterns as JavaScript ones, as JSON Schema wants.

## A document of the routes

In [Laravel](./laravel) and [Symfony](./symfony), with `eugene-erg/assert-http` installed too, a controller already says everything:

```php
#[FromRequest]
final readonly class ChangeOrder
{
    /** @param list<Line> $lines */
    public function __construct(
        #[Path] #[A\Positive] public int $id,
        #[Header('Idempotency-Key')] #[A\Uuid] public string $key,
        #[A\Count(min: 1)] #[A\Each(Line::class)] public array $lines,
        #[Query] public bool $notify = false,
        /** For the courier. */
        #[A\Length(max: 500)] public ?string $note = null,
    ) {}
}

/** Changes an order that is not paid yet. */
public function change(ChangeOrder $change): OrderView
```

One command writes the document:

```bash
php artisan assert:openapi     # Laravel
bin/console assert:openapi     # Symfony
```

Of the class above it makes, among the rest:

```json
"parameters": [
  {"name": "id", "in": "path", "required": true, "schema": {"type": "integer", "exclusiveMinimum": 0}},
  {"name": "Idempotency-Key", "in": "header", "required": true, "schema": {"type": "string", "format": "uuid"}},
  {"name": "notify", "in": "query", "schema": {"type": "boolean", "default": false}}
],
"requestBody": {
  "required": true,
  "content": {"application/json": {"schema": {
    "type": "object",
    "properties": {
      "lines": {"type": "array", "items": {"$ref": "#/components/schemas/Line"}, "minItems": 1},
      "note": {"type": ["string", "null"], "description": "For the courier.", "maxLength": 500}
    },
    "required": ["lines"]
  }}}
}
```

The 400 and the 422 that the framework package answers with are added by themselves. There are no annotations to keep in step with the code, because there is nothing beside the code.

### What is taken from a route

- Optional variables at the end of a route become one path each, all with the same name: `/blog/{page}` and `/blog`.
- The variable patterns become the requirements.
- A route answering GET does not get a separate HEAD.
- A route answering any method is left out, with a warning.
- The request class is the controller argument marked `#[FromRequest]`. Its body is read in the formats the reader consumes, or as multipart/form-data when it takes files.
- The responses are the `#[Responds]` of the controller, or its return type with `#[Status]`.
- Each status of the failures in its `@throws` is a `Problem` response.
- Access in Symfony comes from `access_control` in `security.yaml` and from `#[IsGranted]`. Any role of the rule lets a caller in, and every role of `#[IsGranted]` is needed on top. The rule is the one the caller of your API meets: the one for a request from a public address to the hosts of `servers`. OpenAPI cannot say who calls from where, so a rule only for your internal network is written in words into the description of the operation, and the command warns. A rule that differs by host, scheme, method or path for one route is an error.
- Access in Laravel comes from `auth`, `auth.basic` and `can`, wherever the route gets them: on the route, from its controller (`HasMiddleware`, or `middleware()` in the constructor), from a middleware group, or through an alias, including your own `Authenticate` class.
- If a route is closed but no security scheme is given for its firewall or guard, describing it is an error, not a warning. The route is never described as open.
- The summary and description of an operation come from the PHPDoc of its controller or closure. The first paragraph is the summary; the paragraphs after it, up to the first tag, are the description.

What could not be described is in the warnings of the command.

### The document in the repository

The settings of the command, the security schemes among them, come from the configuration: `assert.openapi` in `config/packages/assert.yaml` for Symfony, in `config/assert.php` for Laravel.

```bash
bin/console assert:openapi            # Symfony
php artisan assert:openapi            # Laravel
php artisan assert:openapi docs/openapi.yaml   # YAML by its name
```

Commit the file, so every change of the API shows in review as a diff of the document. In CI, `--check` writes nothing and fails while the file lags behind the code:

```yaml
- run: php artisan assert:openapi --check
```

The servers of the API go in `servers`, as a list of URLs, or of a URL with a description each.

With `examples: true` (`'examples' => true` in Laravel) the document gets an example for each string with a pattern: the simplest string the pattern matches, by [eugene-erg/regular-expression](/regex/). It is off by default, because readers take an example as a promise: "AAA-0000" passes a pattern of currency codes and is not one. A string with a format, an enumeration or a second pattern gets no example, and neither does one whose example would break its length.

The command also warns about patterns worth a second look, such as a pattern open to ReDoS or a `$` without `D`; `--check` does not fail on them.

It also prints the rules the document cannot express, such as `iban`.

### Moving an application over gradually

An application rarely moves to Assert in one go. Its older controllers are often already described by another tool (NelmioApiDocBundle, Scramble, L5-Swagger) or by hand, and the API still needs one document. Give that document as the base:

```bash
bin/console assert:openapi --base legacy.json     # or base: in config/packages/assert.yaml
php artisan assert:openapi --base=legacy.json     # or 'base' in config/assert.php
```

The routes of Assert are laid into the base:

- An operation the routes describe replaces the operation of the same method and path in the base, whatever its variables are named.
- Everything else in the base stays as it is.
- Schemas that only the replaced operations needed are removed.
- The command prints how many it replaced; `-v` lists them.

Each controller you move goes from the old description to one checked against the code. When nothing is left in the base, drop the option.

Conflicts stop the command with the place and the way out. For example, the base still uses another schema with the name of one of yours, or it is of another OpenAPI version. The base must be a separate file, never the document written: otherwise routes you delete would stay in it. A base in YAML needs ext-yaml or symfony/yaml.

## One schema

Without a framework, or for a part of a document you build yourself with [eugene-erg/open-api](/open-api/):

```php
use EugeneErg\AssertOpenApi\SchemaExporter;

$export = (new SchemaExporter())->export(Assert::attributes(Order::class));

$export->components;    // the schemas of Order and of the classes in it
$export->unexpressed;   // what the schema could not say
```

A rule built in code is exported the same way; its schema is `$export->schema`.

## What a schema cannot say

JSON Schema has no word for a comparison of two fields, a check digit or a callback. Such a rule is not dropped silently. It is listed, with the place and the reason:

```
Booking.to: greaterThan, a comparison with another value of the data
```

The document is then looser than the code, never stricter: a client that follows the document may still get a 422, but is not told that right data is wrong. Tell such rules in words, in the PHPDoc of the field: it becomes the `description`.

The table of what becomes what is in the [readme](/assert/packages/open-api#what-becomes-what).

## From a document to the code

### Classes

`DtoPrinter` writes a class for each object of the document, with the attributes that check it:

```php
use EugeneErg\AssertOpenApi\DtoPrinter;
use EugeneErg\OpenApi\Reader;

$openapi = Reader::readAll(['openapi.json' => file_get_contents('openapi.json')])['openapi.json'];

foreach ((new DtoPrinter())->print($openapi->components->schemas->items, 'App\Dto') as $class => $code) {
    file_put_contents("src/Dto/{$class}.php", $code);
}
```

```php
#[A\Keys(A\KeyCase::Snake)]
final readonly class Order
{
    /**
     * @param array<Line> $lines
     */
    public function __construct(
        #[A\Uuid]
        public string $id,
        #[A\Count(min: 1)]
        #[A\Each(Line::class)]
        public array $lines,
        #[A\DateTime]
        public ?string $placedAt = null,
    ) {}
}
```

Together with [HTTP](./http#calling-an-api) it is a typed client of the API. Run it again when the document changes; the files are written anew, so keep your own code out of them.

### Rules

To check data without generating anything, turn a schema into a rule:

```php
use EugeneErg\AssertOpenApi\SchemaImporter;

$rule = (new SchemaImporter())->import($openapi->components->schemas->items['Order'])->rule;
$rule->violations($data);   // lines[0].qty must be greater than or equal to 1
```

This suits [tests of the contract](./testing#tests-of-the-contract): the answer of your API is checked against the document you publish. `ClassPrinter` writes the rules of a whole document as one PHP class, if you want to read or edit them.
