# Modules

An application is a list of modules, and a module is a class with one method:

```php
final class TasksModule implements Module
{
    public function define(Definition $module): void
    {
        $module->uses(DatabaseModule::class);
        $module->settings(TaskSettings::class);
        $module->bind(Tasks::class, TasksInDatabase::class);
        $module->share(Tasks::class);
        $module->sync(TaskSync::class);
        $module->route('GET', '/rates', ShowRates::class, new ForEveryone());
        $module->commands(ForgetTasks::class);
        $module->jobs(ForgetOldTasks::class);
        $module->migrations(CreateTasks::class);
    }
}
```

| | |
|---|---|
| `uses()` | the modules whose services it takes |
| `bind()` | how a service is made, when its constructor alone does not tell it |
| `share()` | what the others may take |
| `settings()` | classes [made of the environment](./settings) |
| `sync()` | [data and commands for the front](./sync) |
| `signals()` | [by what the front is told of a change](./sync#changes-at-once) |
| `route()`, `routes()` | [addresses of its own](./http) |
| `command()` | [commands of the console](./console) |
| `jobs()` | [work of the background](./jobs) |
| `migrations()` | [changes of the database](./database#migrations) |

The order of the modules in `app.php` does not matter.

## Services

A class whose constructor takes other classes is made by itself, and is not named at all. `bind()` is for the rest:

```php
$module->bind(Tasks::class, TasksInDatabase::class);                       // who stands for the interface
$module->bind(Report::class, ['title' => 'Every day']);                    // data of the constructor
$module->bind(Client::class, static fn(ShopSettings $settings): Client     // a closure takes services too
    => new Client($settings->address));
```

It is [the container of Assert](/assert/container), and all that it can do is here. A service is made once and lives as long as the process; so it does not keep who asks: that comes with the request.

## Borders

A module owns the classes of its namespace. Another module takes one of them when both have agreed: `share()` there, and `uses()` here. Without it the application does not pass [the check](./check):

```
App\Orders\OrdersModule: Its App\Orders\Bill takes App\Tasks\TasksInDatabase, which App\Tasks\TasksModule does not share.
```

Share contracts, and keep the classes that stand for them. Then what is inside of a module may be rewritten, and nobody outside will notice.

Two modules cannot use each other. When they want to, one of them does the work of two, or both need a third.

A class of a library belongs to the module that binds it. When that one shares it, the others take it without `uses()`: `ClockInterface` or `Connection` is a word known to all, whoever stands behind it.

The check sees what constructors and closures take. That a method calls `new` or a static method of another module it does not see: give this to a tool that reads the code, such as [deptrac](https://github.com/deptrac/deptrac).

## Ready modules

| Module | What it gives | Settings |
|---|---|---|
| `Database\DatabaseModule` | [the connection](./database) to PostgreSQL or MySQL | `DATABASE_DSN`, `DATABASE_USER`, `DATABASE_PASSWORD` |
| `Http\WebModule` | [requests as objects](./http#the-input), the factories of PSR-17, the format of the errors | |
| `Cors\CorsModule` | [a front on another domain](./http#a-front-on-another-domain) | `CORS_ORIGINS` |
| `Sync\SyncModule` | the memory of [sync](./sync) in your database | `SYNC_SECRET` |
| `Jobs\JobsModule` | [the queue](./jobs) in your database | |
| `Uploads\UploadsModule` | takes [the files](./files) of the users | `UPLOADS_FOLDER` |
| `SignIn\SignInModule` | the storage of [signing in](./sign-in) and of sessions | |
| `SignInByCode\SignInByCodeModule` | [signing in](./sign-in) by a code sent to an address | `CODE_SECRET`, `CODES_BY`, `MAIL_FROM` |

`SYNC_SECRET` is needed as soon as a module has something for sync, with this module or without it.

A part of one does not suit you? Bind that contract in a module of yours: the ready ones only offer theirs, and give way.

```php
$module->bind(RowMapper::class, OurRows::class);          // a contract of a library
$module->share(RowMapper::class);

$module->uses(WebModule::class);                          // a contract of the ready module itself: it stays its own
$module->bind(ProblemWriter::class, OurProblems::class);
```

Nothing of it suits you? Leave it out, and write a module that shares the same contracts. In a module that you write for others say `offer()` where you would say `bind()`, and they will be able to do the same. The settings that only your offer needs go with it, `$module->offer(Mail::class, MailBySmtp::class, SmtpSettings::class)`: who has a service of their own is not asked for the variables.
