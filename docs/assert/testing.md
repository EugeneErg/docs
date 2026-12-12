# Testing

A rule is an assertion: [eugene-erg/assert-phpunit](https://github.com/EugeneErg/assert-phpunit) gives PHPUnit and Pest one, and a failure lists every violation instead of "false is not true".

```bash
composer require --dev eugene-erg/assert-phpunit
```

```php
use EugeneErg\AssertPhpUnit\AssertsRules;

final class OrderApiTest extends TestCase
{
    use AssertsRules;

    public function testShowsAnOrder(): void
    {
        self::assertMatchesRule(Assert::attributes(OrderResponse::class), $this->get('/orders/1')->json());
    }
}
```

```
Failed asserting that the value matches the rule.
- lines[2].qty must be less than or equal to lines[2].limit
- email must be an email address
```

With Pest, where it is installed:

```php
expect($response->json())->toMatchRule(Assert::attributes(OrderResponse::class));
expect($response->json())->not->toMatchRule(Assert::key('error')->exists());
```

## Tests of the contract

With [eugene-erg/assert-open-api](/assert/packages/open-api), the rule comes from the OpenAPI document: the test checks that a response is what the documentation promises.

```php
$rule = (new SchemaImporter())->import($document->components->schemas['Order'])->rule;

expect($response->json())->toMatchRule($rule);
```
