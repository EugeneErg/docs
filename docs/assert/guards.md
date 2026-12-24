# Arguments of a function

A constructor of your own code is called with values, not with an array: there is nothing to build, only something to refuse. [assert-guard](/assert/packages/guard) has the rules of Assert as functions of one line, which check a value and give it back.

```bash
composer require eugene-erg/assert-guard
```

## One line for an argument

```php
use EugeneErg\AssertGuard\Guard;

final class Subscription
{
    public readonly string $email;

    public function __construct(string $email, public readonly int $months)
    {
        $this->email = Guard::email($email, 'email');
        Guard::between($months, 1, 24, 'months');
    }
}

new Subscription('ann@example.com', 36);
```

```
GuardException: months must be greater than or equal to 1 and less than or equal to 24
```

The last argument is the name for the message. `GuardException` is an `InvalidArgumentException` with the [violations](./violations) of Assert, so their codes, parameters and translations are those your forms have.

## Types after it

```php
$user = Guard::notNull($users->find($id), 'user');     // User, not ?User
$class = Guard::classString($name, Listener::class);   // class-string<Listener>
Guard::instanceOf($listener, Listener::class);         // $listener is a Listener below
```

PHPStan and Psalm read it from annotations, without a plugin.

## Any other rule

Almost every [rule](./rules) about one value has a guard. For a list, one thing of two or a file, `that()` takes a rule:

```php
Guard::that($ids, Assert::each(Assert::value(), Assert::isInt(Assert::value())), 'ids');
// ids[2] must be of type int, string given
```

## When you do not need it

- **Data from outside**, a request or a file: [`Assert::hydrate()`](./classes#building-the-object) tells everything that is wrong in them. A guard stops at the first argument.
- **You use nothing else of Assert**: webmozart/assert guards arguments as well and depends on nothing.
