# Data for the front

The back gives an API, and the front takes what it needs from it by [sync](/standards/sync/). You write what may be read and what may be done; which fields, how many records and when to ask again the front decides.

```php
$module->sync(TaskSync::class);
```

The module names the classes. They are answered under `/sync/`, whatever module they are of, and there is not a single route to write.

## A record

```php
/** Something to do. */
#[Type('task')]
final readonly class TaskView
{
    /**
     * @param string $title  what is to be done
     * @param bool   $isDone whether it is done already
     */
    public function __construct(#[Key] public int $id, #[Version] public int $revision, public string $title, public bool $isDone) {}
}
```

It is a view for the front and not a row of the table: what is not here is not seen. By `#[Version]` the server knows that somebody else has changed the record since this user saw it.

## A read

```php
#[Read('tasks', TaskView::class)]
public function tasks(Page $page, Context $context): Slice
{
    $owner = $context->signedIn()->id;
    $context->follow("tasks of {$owner}");
    $tasks = $this->tasks->take($owner, $page->size + 1, self::cursor($page->after), self::cursor($page->until));

    return Slice::of(array_map(TaskView::of(...), $tasks), $page, static fn(TaskView $task): string => (string) $task->id);
}
```

`follow()` names a topic. When a command says that the topic has changed, those who follow it ask again. `signedIn()` is who asks. A read is closed to a guest until its method says so: [who may](./sign-in#who-may).

## A command

```php
#[Command('addTask')]
public function add(NewTask $new, CommandContext $context): void
{
    $owner = $context->account->id;
    $context->created($new->id, $this->tasks->add($owner, $new->title));
    $context->changed("tasks of {$owner}");
}
```

A command is a transaction, together with its place in the journal: sent twice by a bad connection, it is done once. A guest gives no commands.

- **It may begin again**, when what it has read was changed meanwhile: up to five times. So it changes only the database. What is for the world outside, a letter or a payment, is ordered as [a job](./jobs), or left to `$context->afterwards()`.
- **On MySQL it locks what it reads**: those who work with the same records wait for each other. Read there no more than it needs.
- **To refuse**, throw `Rejected('no_place', 'Tell the address or the point.')`: the front takes the change back and shows why.

## Changes at once

The front asks by itself every minute. To let it know at once, a module names by what it is told:

```php
$module->signals(ToBrowsers::class);     // a class with the interface SignalSender; as many as you like
```

The skeleton has one, by [Centrifugo](https://centrifugal.dev), and `docker compose up` starts it: open the page in two windows, and what is done in one is seen in the other. With the commands there is nothing more to do, `$context->changed()` is enough. What is changed by a job, the console or an address of your own says it itself:

```php
public function __construct(private Signals $signals) {}

$this->signals->changed("tasks of {$owner}");     // the names are those of follow()
```

- **Say it after the transaction.** Who hears it reads at once, and would read what was before. Said inside of one, it goes nowhere, and the log tells of it.
- **It carries no data**, only "read again". Everybody reads by his own rights.
- **It may be lost**, and nothing breaks: the front reads again by time all the same. So it is not for messages to people.
- **Who says it does not know who listens and by what.** For one more way write a `SignalSender` and name it: each signal goes by all of them. One that has failed is told to the log, and the others go on.

In the front it is one line, and the rest of the page does not know of it:

```ts
import { Centrifuge } from 'centrifuge';
import { centrifugo } from '@eugene-erg/sync/centrifugo';

createClient<Server>({ schema, channel: centrifugo(() => new Centrifuge('wss://shop.example/connection/websocket')) });
```

## The rules of the arguments

They are the attributes of [Assert](/assert/), once the module of the site says so:

```php
$module->bind(Hydrator::class, AssertHydrator::class);   // eugene-erg/assert-sync
$module->share(Hydrator::class);
```

The skeleton has it already. Without it only the types are checked.

## The schema

```bash
php console sync:schema
```

It writes `sync.schema.json`: the types, the reads and the commands, with the rules of the arguments and the first paragraphs of your comments. Keep it in the repository. The front makes its types of it:

```bash
npm install https://github.com/EugeneErg/sync-js/releases/download/v1.0.0/sync.tgz
npx @eugene-erg/sync sync.schema.json src/server.ts --name Server
```

The client is not on npm yet, so it is taken from its release. A page that uses it is in [the skeleton](https://github.com/EugeneErg/skeleton/tree/main/front).

- **What would break a front that is out there is not written**: a field that is gone, a rule that is stricter. The command tells what it is; `--accept` says that you mean it.
- **In CI**, `php console sync:schema --check` fails when the file is behind the code.

## Every day

`php console sync:forget` removes what need not be remembered. A command is remembered for 30 days; `--days` says otherwise.
