# Settings from the environment

Variables of the environment are text, and nobody checks them until the code that needs one runs: a forgotten token is found by the first letter that is not sent. With [assert-env](/assert/packages/env) a class says which variables it takes, and everything wrong with them is told at once, at the start.

```bash
composer require eugene-erg/assert-env
```

## A class of settings

```php
use EugeneErg\Assert\Attributes as A;
use EugeneErg\AssertEnv\{Environment, Secret};

enum Mode: string
{
    case Live = 'live';
    case Test = 'test';
}

final readonly class MailSettings
{
    public function __construct(
        #[A\From('MAIL_TOKEN')] public Secret $token,
        #[A\From('MAIL_MODE')] public Mode $mode = Mode::Test,
        #[A\From('MAIL_PER_MINUTE'), A\Between(1, 600)] public int $perMinute = 60,
    ) {}
}

$settings = (new Environment(getenv()))->hydrate(MailSettings::class);
$settings->perMinute;   // 120, an int
```

`"120"` becomes an `int` and `"live"` a case of the enum because the parameters ask for them. An empty variable is as good as none: the default is taken, and without a default the variable must exist. The variables no class names are not looked at.

`hydrate()` throws a [`ValidationException`](./violations) when something is wrong.

## Check them all at the start

`violations()` goes over several classes and builds nothing:

```php
$environment = new Environment(getenv());

foreach ($environment->violations(MailSettings::class, DatabaseSettings::class) as $violation) {
    fwrite(STDERR, $violation->message . PHP_EOL);
}
```

```
MAIL_TOKEN must exist
MAIL_MODE must be one of ["live", "test"]
MAIL_PER_MINUTE must be greater than or equal to 1 and less than or equal to 600
```

Run it when a new version is put on a server, before it takes requests.

## Secrets

A parameter of the type `Secret` keeps a password or a token out of logs: `var_dump()`, `print_r()` and JSON show stars, and it cannot be serialized.

```php
json_encode($settings);         // {"token":"********","mode":"live","perMinute":120}
$settings->token->reveal();     // the value, where it is needed
$settings->token->matches($given);   // compared in a time that does not help to guess it
```

A password in a `string` is a string like any other: nothing hides it.

## When you do not need it

- **Laravel and Symfony** read the environment into their own configuration. The package works beside it, but two places for one setting are one too many.
- **`.env` files** are not read: load them before with a package of your choice, such as `vlucas/phpdotenv`, and give the variables here.
- **Settings from a file**, JSON or PHP, have types already: [`Assert::hydrate()`](./classes#building-the-object) alone is enough.
