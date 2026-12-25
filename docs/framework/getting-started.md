# Getting started

## Install

```bash
composer create-project eugene-erg/skeleton shop
cd shop
docker compose up -d --wait     # PostgreSQL; or name your own database in .env
php console migrate
composer serve                  # http://127.0.0.1:8000/health answers 204
```

PHP 8.3 or newer with `pdo_pgsql`, or `pdo_mysql` for MySQL 8.0. To put the framework into something that exists already: `composer require eugene-erg/framework`.

Until 1.0 a minor version may change what is public.

## What is there

| | |
|---|---|
| `app.php` | the list of the modules, the only place where the application is put together |
| `src/Site` | what is of the whole site: who asks, how the input is checked, `/health` |
| `src/Tasks` | an example: a module with data for the front, a table, a command, a job |
| `public/index.php`, `console` | the two entries |
| `front` | a page with the tasks: TypeScript, no framework |
| `.env` | the settings of this computer |
| `sync.schema.json` | what the front may ask for |

To see the page, leave `composer serve` running and open another terminal:

```bash
cd front
npm install
npm run dev                     # http://localhost:5173
```

Until you put [signing in](./sign-in) there, everybody who comes is one and the same user. Do not publish it so.

## Add something

The front can add a task and finish it. Let it rename one. The arguments of a command are a class, and its attributes are the rules:

```php
// src/Tasks/Sync/RenamedTask.php
final readonly class RenamedTask
{
    /** @param string $title the new one */
    public function __construct(#[KeyOf(TaskView::class)] public int $id, #[A\Length(min: 1, max: 200)] public string $title) {}
}
```

The command is a method of the class that the module has named by `$module->sync()`:

```php
// src/Tasks/Sync/TaskSync.php
/** Gives a task another title. */
#[Command('renameTask')]
public function rename(RenamedTask $task, CommandContext $context): void
{
    $this->tasks->rename($task->id, $task->title);
    $context->changed(self::TOPIC);                  // who has read the list will read it again
}
```

And the work itself, behind the contract `Tasks`:

```php
// src/Tasks/TasksInDatabase.php
public function rename(int $id, string $title): void
{
    $tasks = $this->table->tasks;
    $this->database->execute((new Rows())
        ->from($tasks)
        ->where($tasks->id->equals($id))
        ->update($tasks, ['revision' => $tasks->getInteger('revision')->plus(1), 'title' => $title]));
}
```

There is no route, no controller and no change of the module: it is all.

## Tell the front

```bash
php console check           # is it put together right?
php console sync:schema     # what the front may ask for now
```

`sync.schema.json` has `renameTask` now, with its rules and the words of your comments. The front makes its types of it:

```bash
cd front
npm run server
```

And gives the command, by [the client](https://github.com/EugeneErg/sync-js):

```ts
// front/src/main.ts, in drawn()
item.append(button('Rename', () => {
  const title = prompt('What is to be done', task.title);

  if (title) {
    sync.run('renameTask', { id: task.$key, title });
  }
}));
```

The page shows the new title when the server has answered. To see it at once, tell the effect:

```ts
// front/src/client.ts, in effects
renameTask: (draft, { id, title }) => draft.update('task', id, { title }),
```

## Next

- What a module may say, and what others see of it: [Modules](./modules).
- Reads, commands and the schema: [Data for the front](./sync).
- Users instead of everybody: [Signing in](./sign-in).
- Tables and queries: [The database](./database).
- How to test all this: [Testing](./testing).
