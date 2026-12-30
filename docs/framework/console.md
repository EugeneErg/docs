# The console

A command is a class; its arguments are another one, with the rules of [Assert](/assert/):

```php
#[Command('tasks:forget', 'Removes the tasks finished long ago')]
final readonly class ForgetTasks
{
    public function __construct(private Tasks $tasks, private ClockInterface $clock) {}

    public function __invoke(ForgetArguments $arguments, Output $output): void
    {
        $count = $this->tasks->forgetFinished($this->clock->now()->modify("-{$arguments->days} days"));
        $output->line("Forgotten: {$count}.");
    }
}

final readonly class ForgetArguments
{
    public function __construct(#[Option('forget those finished so many days ago'), A\Between(0, 3650)] public int $days = 30) {}
}
```

```php
$module->commands(ForgetTasks::class);
```

```bash
php console tasks:forget --days=7
php console tasks:forget --help
```
```
tasks:forget [--days=...]

Removes the tasks finished long ago

  --days  int, 30 by default  forget those finished so many days ago
```

A wrong argument is told before the command begins:

```
--days must be greater than or equal to 0 and less than or equal to 3650
```

What a command may take and say: [assert-console](https://github.com/EugeneErg/assert-console).

## Commands of the framework

| | |
|---|---|
| `check` | [is it put together right](./check) |
| `migrate`, `migrate:status`, `migrate:assume`, `migrate:settle` | [the database](./database#migrations) |
| `sync:schema`, `sync:forget` | [data for the front](./sync#the-schema) |
| `jobs:work`, `jobs:failed`, `jobs:retry`, `jobs:forget` | [the background](./jobs) |
| `health` | [does the site work](./deploying#does-it-work) |
| `sign-in:forget` | [signing in](./sign-in#what-to-remember) |

`php console` lists those that your modules bring. The list, the help and `check` work without the settings: a command's services are made when it is run.
