# Why one more framework

A big framework is comfortable from the first day, and it is everywhere: in the models, in the global functions, in the classes yours extend. What an application consists of is found out when it runs: a service nobody has bound is an error of the page that needs it, and any class may reach any other.

The opposite way, libraries put together by hand, has no such trouble, and costs weeks of joining them.

This framework is that joining, and nothing else. An application is a list of modules:

```php
return new App(
    new DatabaseModule(),   // ready ones
    new WebModule(),
    new SyncModule(),
    new JobsModule(),
    new TasksModule(),      // your own
);
```

And a module says all that it has:

```php
$module->uses(DatabaseModule::class);
$module->bind(Tasks::class, TasksInDatabase::class);
$module->sync(TaskSync::class);              // data and commands for the front
$module->jobs(ForgetOldTasks::class);        // the background
$module->migrations(CreateTasks::class);
```

- **You see what there is.** No folder is scanned and no class is found by its name: what is not in [the module](./modules) is not in the application.
- **Mistakes are told at once and all together.** [`php console check`](./check) goes through the wiring without making a single service, so it runs in CI and needs nothing.
- **Your classes stay yours.** They extend nothing of the framework, take what they need in the constructor, and are tested without it.
- **An address cannot be left open by forgetting.** Who may open it is an argument of [the route](./http) that has no default.
- **No half of the work is done.** A command of the front, its rows and [the job](./jobs) it orders are one transaction.
- **Every part is replaced by one line.** The libraries know nothing of the framework, and [the ready modules](./modules#ready-modules) give way to your binding.

## When not to use it

- **You need a stable version today.** Nothing is promised before 1.0: a minor version may change what is public. Take Laravel or Symfony.
- **The pages are made on the server.** There are no templates, forms or assets here: the back is an API. Laravel with Blade or Livewire and Symfony with Twig are made for that.
- **You count on ready packages for everything:** payments, an administrator's panel, mail. Laravel and Symfony have them; here you join a library yourself.
- **Neither PostgreSQL nor MySQL.** The ready modules keep their data in these two only.
- **A few addresses and no more.** [Slim](https://www.slimframework.com/) is smaller.

Beside the others: [Comparison](/framework/comparison).
