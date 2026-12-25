# The background

A job is a class with its data, and a method that does it:

```php
final readonly class TellOfTask
{
    public function __construct(public int $task, public string $title) {}
}

final readonly class Letters
{
    public function __construct(private MailSettings $settings) {}

    #[Job('tasks.tell', attempts: 5, seconds: 60)]
    public function tell(TellOfTask $job): void
    {
        if (!mail($this->settings->boss, 'A new task', $job->title)) {
            throw new RuntimeException("The letter about the task {$job->task} was not taken.");
        }
    }
}
```

```php
$module->jobs(Letters::class);      // and new JobsModule() in app.php
```

Add it where the data is written:

```php
public function __construct(private Jobs $jobs) {}

$this->jobs->add(new TellOfTask($id, $title));
```

It is a row of your database. Added in a transaction, it is there only if the transaction is: no letter about what was undone, and nothing done without its letter. A command of sync is a transaction already.

## Who does them

```bash
php console jobs:work
```

- **Supervisor or systemd** run it all the time, and begin it anew when it ends. Run as many as you need. After a new version is laid out, restart them.
- **Cron**, where nothing may run all the time: `php console jobs:work --once --seconds=50` every minute.
- **`jobs:work mail`** does the jobs of one queue, so that slow ones do not hold up the rest: `#[Job('…', queue: 'mail')]`.

## By a schedule

```php
#[Job('tasks.forget')]
#[Every('20 3 * * *')]
public function __invoke(ForgetOld $job): void
```

It needs no cron of its own: a worker does it, once, however many of them there are.

## When it fails

Any exception is a failure, and the job is tried again: after 10 seconds, 40, some minutes, and so on up to its `attempts`. Then it waits for you:

| | |
|---|---|
| `php console jobs:failed` | what has failed, and why |
| `php console jobs:retry --all` | the reason is gone, try again |
| `php console jobs:forget <id>` | it is not needed any more |

**A job may be done twice**, when a worker dies after the work and before it has said so. What is only in your database can be done exactly once, with `Run::finish()` in its transaction; for the world outside look first whether it is done. All about it is in [the library](https://github.com/EugeneErg/jobs#once-or-twice).
