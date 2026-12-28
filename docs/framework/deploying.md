# On the server

```bash
composer install --no-dev --optimize-autoloader
php console check --settings      # the values of this server
php console migrate
```

- **The web server** gives the folder `public/`, and sends the rest to `public/index.php`.
- **The settings** are real variables of the environment, not a file.
- **Workers**, if there are jobs: `php console jobs:work` under systemd or Supervisor, restarted after every new version. Or by cron, see [The background](./jobs#who-does-them).
- **Centrifugo**, if the front is to see [changes at once](./sync#changes-at-once): with `centrifugo.json` of the skeleton, where `allowed_origins` names your site, and with the key of `CENTRIFUGO_SECRET`. The web server passes `/connection/websocket` to it, and nothing else. Without it the front asks every minute.
- **[The files](./files) of the users** are in `UPLOADS_FOLDER`: outside of `public/`, not deleted by a new version of the site, one for all its servers, and in your backups.

Every day, for what you have:

```
17 4 * * *  php /srv/shop/console sync:forget
27 4 * * *  php /srv/shop/console sign-in:forget
37 4 * * *  php /srv/shop/console uploads:forget
```

## Does it work

```php
new App(
    // ...
    new HealthModule(),
);
```

`GET /health` answers 200 while the site works and 503 while it does not, for the service that watches it. Anybody may open it, so it says nothing else. What is wrong is in the log, and on the server:

```bash
php console health                # exits with 1 when the site does not work
```

| What is asked | When it is not well |
| --- | --- |
| The database | it does not answer, or a migration is not done |
| [The background](./jobs) | a job could be taken more than ten minutes ago, and nobody has done it; `new JobsModule(lateAfter: 60)` says otherwise |
| [The files](./files) | one cannot be written, read and removed |

Only the modules you have are asked. Jobs that have failed for good are told by the console, and the site is well with them.

A check of your own is a class that a module names:

```php
$module->health(PostWorks::class);

final readonly class PostWorks implements HealthCheck
{
    public function __construct(private Post $post) {}

    public function check(): ?string
    {
        $this->post->ping(); // any exception means that the site does not work

        return $this->post->balance() > 100 ? null : 'The money for letters is running out.'; // it works, but look at it
    }
}
```

Name only that without which the site is of no use: a server that answers 503 may be taken out of work.

## What is slow

A request that took longer than a second is in the log, one to sync with the names of what it asked for:

```
[warning] slow: POST /sync/read (books, cart) took 2.31 s {"request":"9f86d081884c7d659a2feaa0c55ad015"}
```

`new WebModule(slowAfter: 0.3)` says otherwise. The query of an address is not written: there may be a secret in it. By the number you find [the other lines](./http#which-line-of-the-log) of the same request.

## In CI

```bash
php console check                 # the wiring
php console sync:schema --check   # the file for the front is as the code is
vendor/bin/phpunit
```

The first two need neither the settings nor a database.

## A process that lives long

`$app->http($environment)` gives a handler of PSR-15 that may answer many requests: who asks is never kept in a service of the framework. Keep it so in yours. There is no ready entry for RoadRunner or FrankenPHP yet, and nobody has tried the framework under them for long.
