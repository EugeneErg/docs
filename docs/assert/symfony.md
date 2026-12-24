# Symfony

`eugene-erg/assert-symfony` is a constraint for the validator of Symfony, so the rules run wherever it does: forms, `#[MapRequestPayload]`, Messenger, API Platform. With `assert-http` beside it, controllers take and return your classes.

```bash
composer require eugene-erg/assert-symfony
```

The constraint needs no setup. The database, controllers and the document need the bundle, in `config/bundles.php`:

```php
EugeneErg\AssertSymfony\AssertBundle::class => ['all' => true],
```

## A class

```php
use EugeneErg\Assert\Attributes as A;
use EugeneErg\AssertSymfony\Matches;

#[Matches]
final readonly class Order
{
    public function __construct(
        #[A\Email] public string $email,
        #[A\Each(Line::class)] public array $lines,
    ) {}
}

$validator->validate($order);   // email: …; lines[1].qty: …
```

One `#[Matches]` on the class turns all the attributes of Assert on. Constraints of Symfony may stand beside them.

## A property or a field of a form

An attribute cannot hold a rule built in code, so it names the static method that makes it:

```php
#[Matches([OrderRules::class, 'email'])]
public string $email;
```

In a form the rule is given as it is:

```php
$builder->add('email', EmailType::class, [
    'constraints' => [new Matches(Assert::that(Assert::value())->email())],
]);
```

Violations lie at property paths, `lines[1].qty`, so the form shows each at its field.

## A service or a command

```php
use EugeneErg\AssertSymfony\Violations;

$order = Assert::hydrate(Order::class, $data, Violations::exception($data));
```

The failure is `ValidationFailedException`, as Symfony throws.

## A request as an argument

`#[MapRequestPayload]` and `#[MapQueryString]` give a controller several objects, each from one place. With [`eugene-erg/assert-http`](./http) one class takes everything:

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
#[Route('/orders/{id}', methods: ['GET'])]
public function show(ShowOrder $query): OrderView
{
    return $this->orders->view($query);
}
```

The return type is the answer: 200, or the code of `#[Status(201)]` on the method, or 204 for `void`. An error of the client is an exception with a status:

```php
#[Status(404)]
final class OrderNotFound extends FailureException {}

throw new OrderNotFound('No order 7');
```

A refused request is a `Problem` of RFC 9457 in `application/problem+json`: 422 with the errors, 400 for a body that cannot be read. The bundle writes only these. Your other exceptions, those of `#[MapRequestPayload]` among them, are written as before.

### More than one answer

When a method has several answers, declare them and return a `Reply`:

```php
#[Responds(OrderView::class, 200)]
#[Responds(Queued::class, 202)]
public function show(ShowOrder $query): Reply
```

In debug, a `Reply` nobody declared is an error naming the attribute to add.

## The database

`#[Exists]` and `#[Unique]` ask Doctrine, one query for a whole list: [The database](./database).

## The OpenAPI document

With `eugene-erg/assert-open-api` one command writes it from the routes, with the access of `security.yaml`, and `--check` keeps it honest in CI: [OpenAPI](./open-api#a-document-of-the-routes).

```bash
bin/console assert:openapi
```

## The profiler

In dev, with `AssertBundle` on, the profiler has a panel **Assert**: every check of the request, whoever made it. That is the validator, an argument of a controller, and `Assert::hydrate()` in a service too. There is nothing to turn on.

- Each rule with the line of your code that called it, how many times, how many failed, and the time.
- For the first ten that failed, the violations with their codes and the data they are about.
- The number of failed checks is in the toolbar. For a command, run it with `--profile`.

For a log of your own in production, see [Watching the checks](./violations#watching-the-checks).

## Calling another API

Requests by HttpClient, with the same classes as in [HTTP](./http#calling-an-api):

```php
use EugeneErg\AssertSymfony\Http\{ClientRequestWriter, ClientResponseReader};

$response = (new ClientRequestWriter($httpClient))
    ->write(Output::of($query), 'GET', 'https://api.test/orders/{id}');
$order = (new ClientResponseReader())->read($response)->hydrate(OrderView::class);
```

## Messages

The translator of the validator gets the messages of Assert as they are, in English. For other languages see [Violations](./violations#machine-translation).
