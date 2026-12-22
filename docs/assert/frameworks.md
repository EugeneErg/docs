# Laravel and Symfony

The rules work in any PHP code. Two packages put them where a framework expects its own validation, so the errors go back to the form or into a 422 as the framework's would.

## Laravel

```bash
composer require eugene-erg/assert-laravel
```

A form request checked by the attributes of a class, which it then becomes:

```php
use EugeneErg\AssertLaravel\ValidatesWithAssert;

final class StoreOrder extends FormRequest
{
    /** @use ValidatesWithAssert<Order> */
    use ValidatesWithAssert;

    protected function dataClass(): string
    {
        return Order::class;
    }
}

public function store(StoreOrder $request)
{
    $order = $request->toObject();
}
```

In a controller or a service, the exception of Laravel instead of Assert's:

```php
use EugeneErg\AssertLaravel\Errors;

$order = Assert::hydrate(Order::class, $request->all(), Errors::exception());
```

One field among the rules of Laravel: `new Matches($rule)`; a violation inside the field gets its own key, `order.lines.0.qty`.

## Symfony

```bash
composer require eugene-erg/assert-symfony
```

A class by its attributes, wherever the validator runs (`#[MapRequestPayload]`, Messenger, API Platform):

```php
use EugeneErg\AssertSymfony\Matches;

#[Matches]
final readonly class Order { /* attributes of Assert */ }
```

A property by a rule: an attribute names the static method that makes it, `#[Matches([OrderRules::class, 'email'])]`. A field of a form: `'constraints' => [new Matches($rule)]`. In code, `Violations::exception($data)` throws `ValidationFailedException`, as Symfony does.

The violations keep the code of Assert and lie at property paths (`lines[1].qty`), so forms show each at its field.

## Any request

A field of a class can come from anywhere in a request, not only its body: [eugene-erg/assert-http](/assert/packages/http) reads the path, the query, the headers and the cookies, in the styles of OpenAPI, makes their strings the types of the fields, and says where a value was.

```php
final readonly class ShowOrders
{
    public function __construct(
        #[Path] #[A\Positive] public int $customer,
        #[Header('X-Request-Id')] #[A\Uuid] public string $requestId,
        #[Query] #[A\Positive] public int $page = 1,
    ) {}
}

$orders = (new RequestReader())->read($request)->hydrate(ShowOrders::class);   // query.page must be greater than 0
return (new ResponseWriter())->write(Output::of($orders), 200);
```

The package knows no framework: it reads and writes PSR-7, and its interfaces are implemented by the adapters. `RequestReader` and `ResponseWriter` above are those of `EugeneErg\AssertLaravel\Http` or `EugeneErg\AssertSymfony\Http`; for Laravel the path is the parameters of the route as they were in the URL, for Symfony its `_route_params`. The same class goes the other way too: `ClientRequestWriter` sends `Output::of($query)` to an API you call with the client of the framework, and `ClientResponseReader` checks what the API answered, whatever its status.

## Controllers

A class marked `#[FromRequest]` (eugene-erg/assert-http) is what a controller takes as it is, and a `Reply` is what it returns:

```php
#[FromRequest]
final readonly class ShowOrder
{
    public function __construct(#[Path] #[A\Positive] public int $id, #[Query] public int $page = 1) {}
}

#[Responds(OrderView::class, 200)]
#[Responds(status: 404)]
public function show(ShowOrder $query): Reply
{
    return new Reply($this->orders->view($query), 200);
}
```

In Laravel the service provider is discovered; in Symfony add `AssertBundle` to `config/bundles.php`. The class itself knows no framework.

A request it refuses is answered as a `Problem` (RFC 9457) in `application/problem+json`: a violation a 422 with its errors, a body not in its format a 400.

```json
{"title": "Unprocessable Content", "status": 422, "type": "about:blank",
 "detail": "The request breaks the rules of its fields.",
 "errors": [{"in": "path", "pointer": "/id", "code": "greaterThan", "detail": "path.id must be greater than 0"}]}
```

Only these are written so: any other exception the framework writes as it does. In Laravel, `assert.errors` set to `laravel` keeps its own errors instead (`{message, errors: {"path.id": [...]}}`, as Precognition and forms of JSON expect).

`#[Responds]` says what the method answers, as many as it has; the OpenAPI document of the route is made of them. In debug (dev and the tests) a `Reply` none of them declares is an error naming the attribute to add, so the document cannot drift from the code. A closure a route calls declares the same way, and is checked as well (in Laravel cached by `route:cache` or not):

```php
Route::get('/orders/{id}', #[Responds(OrderView::class)] fn(ShowOrder $query) => new Reply($orders->view($query)))
    ->name('orders.show');
```

Give such a route a name: the document takes the name of the operation from it.

### Data as the return type

A controller can also return its data directly. The return type says what it answers, and `#[Status]` gives the code: on the data class (`#[Status(202)] final class Queued`) or on the method. Without it the code is 200, and 204 for `void`.

```php
/** @throws OrderNotFound */
#[Status(201)]
public function create(NewOrder $order): OrderView
{
    return $this->orders->create($order);
}

#[Status(404)]
final class OrderNotFound extends FailureException {}   // throw new OrderNotFound('No order 7');
```

A `Failure` the controller throws (a `FailureException`, or any exception implementing the interface) is answered with its `Problem` in `application/problem+json`; in Laravel it is not reported, and it stays a Problem whatever `assert.errors` is. The `@throws` of the controller put each status of its failures into the document.

What the framework writes itself is left to it: a `Response`, a `Reply`, `mixed`, and in Laravel models, collections, views and other `Responsable` objects. A nullable data class (`?OrderView`) is an error, since null answers nothing: return `void` or declare `#[Responds]`.

## Routes for the OpenAPI document

With eugene-erg/assert-open-api installed, each adapter's `OpenApi\RouteDescriber` describes the routes whose controller or closure declares `#[Responds]` or returns a data class (or `void`). The bridge builds the operations of the document from these descriptions. Routes of other bundles and packages are left out.

```php
// Symfony: the security scheme of each firewall, by its pattern
$described = (new RouteDescriber(firewalls: ['^/api' => 'bearer']))->describe($router->getRouteCollection());

// Laravel: the security scheme of each guard
$described = (new RouteDescriber(guards: ['sanctum' => 'bearer']))->describe(Route::getRoutes()->getRoutes());
```

What each description takes from the route:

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

`$described->warnings` lists what could not be described.

### The document in the repository

One command writes the document. Its settings, the security schemes among them, come from the configuration: `assert.openapi` in `config/packages/assert.yaml` for Symfony, in `config/assert.php` for Laravel.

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

The command also prints the warnings of the routes and the rules the document cannot express, such as `iban`.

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

## Messages

The messages are English. For other languages, translate the violations with [eugene-erg/assert-icu-i18n-translator](/assert/packages/icu-i18n-translator) before they reach the framework.
