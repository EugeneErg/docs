# Settings

A class says which variables of the environment it takes, of what types and within what limits:

```php
use EugeneErg\Assert\Attributes as A;
use EugeneErg\AssertEnv\Secret;

final readonly class CodeSettings
{
    public function __construct(
        #[A\From('CODE_SECRET')] public Secret $secret,
        #[A\From('MAIL_FROM'), A\Email] public string $from = 'robot@shop.example',
    ) {}
}
```

```php
$module->settings(CodeSettings::class);
```

After that it is a service like any other: take it in a constructor or in a closure of `bind()`.

The application does not start with a wrong value, and tells all of them at once, whatever modules they are of:

```bash
php console check --settings
```
```
App\SignIn\CodeSettings: CODE_SECRET must exist
```

Run it on the server before the new version is let in. Without `--settings` the values are not looked at, so that CI needs none.

`Secret` shows stars in a dump and in a log; `reveal()` tells the value. What else the class may say: [Settings from the environment](/assert/environment).

## Where the variables come from

The framework reads no files. What it takes is an `Environment`, and the entries make it:

```php
(require __DIR__ . '/../app.php')->serve(new Environment(getenv()));
```

The skeleton reads `.env` by [vlucas/phpdotenv](https://github.com/vlucas/phpdotenv) in `environment.php`; real variables win over it. A test gives an array: `new Environment(['DATABASE_DSN' => …])`.
