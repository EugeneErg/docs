# Frameworks

The rules work in any PHP code: `Assert::hydrate()` needs an array and nothing else. A package of a framework does not add rules. It puts them where the framework expects validation, so the errors go back to the form or into a 422 as its own would.

## What each package does

| | [Laravel](./laravel) | [Symfony](./symfony) |
|---|---|---|
| Package | `eugene-erg/assert-laravel` | `eugene-erg/assert-symfony` |
| Setup | none | none for the validator; `AssertBundle` for the rest |
| One field | `new Matches($rule)` among the rules | `new Matches($rule)` among the constraints |
| A whole class | `ValidatesWithAssert` in a form request | `#[Matches]` on the class |
| The failure in your code | `Errors::exception()` → `ValidationException` | `Violations::exception($data)` → `ValidationFailedException` |
| [The database](./database) | `#[Exists]`, `#[Unique]` by tables and models | `#[Exists]`, `#[Unique]` by entities of Doctrine |
| [A request as an argument](./http), with `assert-http` | yes | yes |
| Every check in the profiler | no | [the panel Assert](./symfony#the-profiler) |
| Errors of RFC 9457, with `assert-http` | yes, or those of Laravel | yes |
| [The OpenAPI document](./open-api), with `assert-open-api` | `php artisan assert:openapi` | `bin/console assert:openapi` |

The classes with attributes are the same in both. They know neither framework, so they can move between projects, or be shared by an application and a client of its API.

## How far to go

1. **One field.** Add the package, use `Matches` for a check the framework has no word for. Everything else stays.
2. **One class.** Describe the data by attributes in place of an array of rules, and get an object instead of an array.
3. **Controllers.** Add `assert-http`: a controller takes your class and returns your class.
4. **The document.** Add `assert-open-api`: it is written from the same classes.

Each step works without the next, and old controllers keep working beside new ones.

## No package for your framework

Slim, Mezzio, or any other with PSR-7 requests: [`eugene-erg/assert-http`](./http) reads and writes them itself.

```php
$app->put('/orders/{id}', function ($request, $response, array $route) use ($reader, $writer, $orders) {
    $change = $reader->read($request, $route)->hydrate(ChangeOrder::class);

    return $writer->write(Output::of($orders->change($change)), 200);
});
```

## Your own framework

A framework with requests of its own needs four small classes, each an interface of `assert-http`: `ReadsRequests` and `WritesResponses` for its requests and responses, `WritesRequests` and `ReadsResponses` for its HTTP client. What they share, such as decoding a body by its type, is already written: `Decoders` and `Output`. The [readme](/assert/packages/http#writing-a-request-or-a-response) tells what each has to do.

To have the document of its routes too, describe each route as a `RouteDescription` of `assert-open-api`, and give them to `DocumentBuilder`: see its [readme](/assert/packages/open-api#routes-of-a-framework).
