# Testing

Most of your classes know nothing of the framework: give them what they take, and look at what they do. For the rest take the whole application, as `app.php` makes it, with a real database.

```php
abstract class ApplicationCase extends TestCase
{
    private App $app;
    private Environment $environment;

    protected function setUp(): void
    {
        $this->app = require __DIR__ . '/../app.php';
        $this->environment = new Environment(getenv());
        // the tables are made and emptied here
    }
}
```

The skeleton has this class already, for a database whose name ends with `_test`.

## As the front does

`Front` of sync asks as a browser does, and gives back plain arrays:

```php
$token = $this->app->start($this->environment)->get(Sessions::class)->start('anna')->token;
$front = new Front($this->app->http($this->environment), new Psr17Factory(), ['Authorization' => "Bearer {$token}"]);

$id = Front::newId();
$front->run('addTask', ['id' => $id, 'title' => 'Write a module']);
$front->run('finishTask', ['id' => $id]);

self::assertSame([['title' => 'Write a module', 'isDone' => true]], $front->list('tasks', ['title', 'isDone']));
```

What must be refused:

```php
$refusal = $front->refusal('addTask', ['id' => Front::newId(), 'title' => '']);

self::assertSame('/title', $refusal->violations[0]->pointer);
```

Two of them are two browsers. Without the header it is a guest. In the skeleton all this is `$this->front('anna')`.

## With a file

```php
$front = $this->front('anna');
$photo = $front->file(file_get_contents(__DIR__ . '/cat.png'));

$front->run('addTask', ['id' => Front::newId(), 'title' => 'Paint it', 'photo' => $photo]);
```

It brings the file to `/files`, as a page does. Give the tests an `UPLOADS_FOLDER` of their own.

## What the front hears

`Heard` of sync listens instead of [the channels](./sync#changes-at-once), and tells how many times it was said that a topic has changed:

```php
$heard = new Heard(new Topics('a secret of the test'));
$old = new OldTasks($tasks, $heard->signals(), $clock);
$old->forget(days: 0);

self::assertSame(1, $heard->times(TasksTopic::of('anna')));
```

For the whole application give it as the service, by a module of the tests. Take the topics with the same `SYNC_SECRET`, and the commands are heard too:

```php
$module->bind(Signals::class, $heard->signals());
$module->share(Signals::class);
```

This is needed where a test is one transaction that is rolled back: inside of a transaction the real signals go nowhere.

## By an address

```php
$response = $this->app->http($this->environment)->handle(new ServerRequest('GET', '/health'));

self::assertSame(204, $response->getStatusCode());
```

## The console and the jobs

```php
$output = new MemoryOutput();
$code = $this->app->console($this->environment, $output)->run(['console', 'jobs:work', '--once']);

self::assertSame([0, ['Jobs: 1.']], [$code, $output->lines()]);
```

To test the work without the application there is `JobQueue`, [the queue in memory](https://github.com/EugeneErg/jobs#in-your-tests).

## A service

```php
$tasks = $this->app->start($this->environment)->get(Tasks::class);
```

`start()` gives the container. In the tests only: a class that asks for the container does not pass [the check](./check).

## Something else instead of a part

A module at the end of the list may stand for a neighbour of the application, a gateway of payments for example. Leave the module with the real one out of the list, and put yours there:

```php
new App(new DatabaseModule(), new OrdersModule(), new PaymentsForTests());
```
