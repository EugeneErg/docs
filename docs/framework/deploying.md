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

## In CI

```bash
php console check                 # the wiring
php console sync:schema --check   # the file for the front is as the code is
vendor/bin/phpunit
```

The first two need neither the settings nor a database.

## A process that lives long

`$app->http($environment)` gives a handler of PSR-15 that may answer many requests: who asks is never kept in a service of the framework. Keep it so in yours. There is no ready entry for RoadRunner or FrankenPHP yet, and nobody has tried the framework under them for long.
