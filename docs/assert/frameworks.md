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

$orders = Input::of($request)->hydrate(ShowOrders::class);   // query.page must be greater than 0
```

It works with a request of Symfony or Laravel, of PSR-7, or the parts of any other, and takes decoders of bodies of your own. The same class goes the other way too: `Output::of($object)` writes a request to an API you call or your response, and `Input::ofClient($response)` checks what the API answered.

## Messages

The messages are English. For other languages, translate the violations with [eugene-erg/assert-icu-i18n-translator](/assert/packages/icu-i18n-translator) before they reach the framework.
