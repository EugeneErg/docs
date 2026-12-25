# The database

`DatabaseModule` gives one `Connection` to PostgreSQL or MySQL 8.0, opened when it is needed first. Queries are objects of [Preparer](/preparer/), the same for both.

```php
$module->uses(DatabaseModule::class);
$module->bind(Tasks::class, TasksInDatabase::class);
```

```php
final readonly class TasksInDatabase implements Tasks
{
    public function __construct(private Connection $database, private TaskTable $table) {}

    public function some(string $owner, array $ids): array
    {
        $tasks = $this->table->tasks;

        return $this->database->fetchAll((new Rows())
            ->from($tasks)
            ->where($tasks->owner->equals($owner))
            ->where($tasks->id->in(...$ids))
            ->select(['id' => $tasks->id, 'revision' => $tasks->revision, 'title' => $tasks->title, 'isDone' => $tasks->finished_at->isNull()->not()]), class: Task::class);
    }
}
```

With `class:` the rows are objects, built by the names of the constructor and [checked by Assert](/preparer/objects). Without it they are arrays.

It is not an ORM: nothing is loaded later, and an object is not saved back. So a module has a contract, `Tasks`, and one class that knows its tables.

## Transactions

```php
$this->database->transaction(function () use ($input): void {
    $id = $this->tasks->add($input->owner, $input->title);
    $this->jobs->add(new TellOfTask($id, $input->title));
});
```

The connection is one for all the modules, so what they do inside is done together: the rows, the job, the journal of sync. A command of sync is in a transaction already.

## Migrations

```php
$module->migrations(CreateTasks::class, AddDeadline::class);
```

```php
final readonly class CreateTasks implements Migration
{
    public function name(): string
    {
        return 'tasks:table';       // stays forever: the database knows the migration by it
    }

    public function steps(): array
    {
        return [new CreateTable(new Table('tasks', columns: [
            'id' => Column::bigInt()->identity()->primaryKey(),
            'revision' => Column::integer(),
            'title' => Column::varchar(200),
            'finished_at' => Column::dateTime(timeZone: true)->nullable(),
        ]))];
    }
}
```

All of them stay in the list, the old ones too, in the order they are to be done. Those of the modules this one uses are done before, because its tables may refer to theirs. A migration takes services in its constructor, and describes the table by itself, not by the class the code reads with: that one will change.

| | |
|---|---|
| `php console migrate` | does what is not done yet |
| `php console migrate:status` | tells what is done |
| `php console migrate:assume <names>` | writes down as done what the database has already: for a base that is older than the application |
| `php console migrate:settle <name> --done` | tells about a step that was interrupted; `--done=false` to do it again |

MySQL does not undo a changed table, so a migration that broke in the middle is not begun again blindly: you look, and tell what is there. The rest is in [the library](https://github.com/EugeneErg/migrations).

## Another connection

Bind and share `Connection` in a module of yours instead of `DatabaseModule`. The ready modules take whatever is shared. To make the objects of the rows in another way, bind and share `RowMapper` only.
