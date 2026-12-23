# Laravel

`eugene-erg/assert-laravel` puts the rules where Laravel expects validation. You can start with one field of an existing form request and go as far as controllers without form requests at all; each step works without the next.

```bash
composer require eugene-erg/assert-laravel
```

The service provider is discovered. Nothing changes in the validation you already have.

## One field

Among the rules of Laravel, for a check it has no word for:

```php
use EugeneErg\AssertLaravel\Matches;

$request->validate([
    'email' => ['required', new Matches(Assert::that(Assert::value())->email())],
    'order' => [new Matches(Assert::attributes(Order::class))],
]);
```

A violation deep inside the field gets a key of its own, `order.lines.0.qty`, so the form shows it in its place.

## A form request

The class with attributes replaces the array of rules, and the request becomes its object:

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
    $order = $request->toObject();   // Order
}
```

`authorize()` and `rules()` work as before, so an old form request can move over field by field.

## A service or a command

`Errors::exception()` makes the failure Laravel's own `ValidationException`, which becomes a redirect with errors or a 422:

```php
use EugeneErg\AssertLaravel\Errors;

$order = Assert::hydrate(Order::class, $data, Errors::exception());
```

## A request as an argument

With [`eugene-erg/assert-http`](./http) a controller takes the class itself, read from the path, the query, the headers and the body:

```bash
composer require eugene-erg/assert-http
```

```php
#[FromRequest]
final readonly class ShowOrder
{
    public function __construct(
        #[Path] #[A\Positive] public int $id,
        #[Query] public int $page = 1,
    ) {}
}

/** @throws OrderNotFound */
public function show(ShowOrder $query): OrderView
{
    return $this->orders->view($query);
}
```

There is no form request, no `$request->route('id')`, and no resource. The return type is the answer: 200, or the code of `#[Status(201)]` on the method, or 204 for `void`.

An error of the client is an exception with a status:

```php
#[Status(404)]
final class OrderNotFound extends FailureException {}

throw new OrderNotFound('No order 7');
```

What Laravel answers with itself, such as a `Response`, a model, a view or a resource, stays Laravel's. Old and new controllers live side by side.

### More than one answer

When a method has several answers, declare them and return a `Reply`:

```php
#[Responds(OrderView::class, 200)]
#[Responds(Queued::class, 202)]
public function show(ShowOrder $query): Reply
```

In debug, a `Reply` nobody declared is an error naming the attribute to add.

### Which format the errors have

By default a refused request is a `Problem` of RFC 9457 in `application/problem+json`. If your front end waits for the errors of Laravel, `{message, errors: {…}}`, as Precognition does, set `assert.errors` to `laravel` in the configuration.

## The database

`#[Exists]` and `#[Unique]` on a property, one query for a whole list: [The database](./database).

## The OpenAPI document

With `eugene-erg/assert-open-api` one command writes it from the routes, and `--check` keeps it honest in CI: [OpenAPI](./open-api#a-document-of-the-routes).

```bash
php artisan assert:openapi
```

## Calling another API

Requests by the HTTP client of Laravel, with the same classes as in [HTTP](./http#calling-an-api):

```php
use EugeneErg\AssertLaravel\Http\{ClientRequestWriter, ClientResponseReader};

$response = (new ClientRequestWriter(Http::getFacadeRoot()))
    ->write(Output::of($query), 'GET', 'https://api.test/orders/{id}');
$order = (new ClientResponseReader())->read($response)->hydrate(OrderView::class);
```

`Http::fake()` works in the tests, as it is the same client.

## Messages

They are in English and do not go through `lang/`. For other languages see [Violations](./violations#machine-translation).
