# Getting started

## Install

```bash
composer require eugene-erg/dialogs
```

PHP 8.3 or newer with `mbstring`, and a [PSR-20](https://www.php-fig.org/psr/psr-20/) clock, for example `symfony/clock`. Until 1.0 a minor version may change what is public; 0.3 does not read the dialogs of 0.2.

## Steps

A step is a question and all that is known by the time it is asked. The answers to choose from are an enum with labels:

```php
use EugeneErg\Dialogs\Attributes\Step;
use EugeneErg\Dialogs\Contracts\{LabelInterface, StepInterface};
use EugeneErg\Dialogs\Message\Message;

enum Size: string implements LabelInterface
{
    case Small = '30';
    case Big = '40';

    public function label(): string
    {
        return $this->value . ' cm';
    }
}

#[Step('pizza.size')]
final readonly class AskSize implements StepInterface
{
    public function __construct(public int $pizza)
    {
    }

    public function message(): Message
    {
        return Message::text('What size?')->choices(...Size::cases());
    }
}

#[Step('pizza.address')]
final readonly class AskAddress implements StepInterface
{
    public function __construct(public int $pizza, public Size $size)
    {
    }

    public function message(): Message
    {
        return Message::text("A pizza of {$this->size->label()}. Where to?");
    }
}
```

The name in `#[Step]` goes to the database: a class may be renamed, a name may not.

## The scenario

It begins with a start and ends with a result. Both are classes of yours:

```php
use EugeneErg\Dialogs\Attributes\{Result, Scenario};
use EugeneErg\Dialogs\Contracts\ResultInterface;
use EugeneErg\Dialogs\Transition\Repeat;

final readonly class PizzaStart
{
    public function __construct(public int $pizza)
    {
    }
}

#[Result('pizza.ordered')]
final readonly class Ordered implements ResultInterface
{
    public function __construct(public int $pizza, public Size $size, public string $address)
    {
    }

    public function message(): Message
    {
        return Message::text('We are cooking!');
    }
}

#[Scenario('pizza')]
final readonly class PizzaScenario
{
    public function start(PizzaStart $start): AskSize
    {
        return new AskSize($start->pizza);
    }

    public function size(AskSize $step, Size $size): AskAddress
    {
        return new AskAddress($step->pizza, $size);
    }

    public function address(AskAddress $step, string $address): Ordered|Repeat
    {
        return mb_strlen($address) < 5
            ? new Repeat('Is it a real address?')
            : new Ordered($step->pizza, $step->size, $address);
    }
}
```

The names of the methods mean nothing; the types say all. Whatever the person writes in place of a size, the question is asked again: there is no method for it.

## Try it

No messenger and no database are needed:

```php
use EugeneErg\Dialogs\Testing\Talk;

Talk::with(new PizzaScenario())
    ->start(new PizzaStart(7))
    ->say('hm')
    ->assertAsked(new AskSize(7))
    ->press(Size::Big)
    ->say('Main street, 5')
    ->assertResult(new Ordered(7, Size::Big, 'Main street, 5'));
```

## Run it

A router says which message starts what:

```php
use EugeneErg\Dialogs\Contracts\RouterInterface;
use EugeneErg\Dialogs\Incoming;
use EugeneErg\Dialogs\Routing\Open;

final readonly class Router implements RouterInterface
{
    public function command(Incoming $message): ?Open
    {
        return $message->text() === '/order' ? new Open(new PizzaStart(7)) : null;
    }

    public function reply(ResultInterface $about, Incoming $message): ?Open
    {
        return null;
    }

    public function other(Incoming $message): ?Open
    {
        return null;
    }
}
```

```php
use EugeneErg\Dialogs\{Engine, Outbox, Scenarios};

$engine = new Engine(new Scenarios([PizzaScenario::class]), $storage, $clock, new Router());
$outbox = new Outbox($engine, $storage, ['telegram' => $channel], $clock);

// a webhook
foreach ($receiver->read($request) as $message) {
    $outcome = $engine->receive($message);
    $outbox->answer($message);

    if ($outcome->result instanceof Ordered) {
        $kitchen->cook($outcome->result);
    }
}

// every minute
$engine->tick();
$outbox->deliver();
```

`$storage` is [a storage](./storage), `$channel` and `$receiver` are [a channel](./channels) of the messenger; for Telegram [they are ready](./telegram). To see all of them at work, run [the example](https://github.com/EugeneErg/dialogs/tree/main/examples/telegram-sign-in).

## Next

- All the kinds of answers, going back, one scenario inside another: [Scenarios and steps](./scenarios).
- Buttons, files, several languages: [Messages](./messages).
- Reminders, payments, a blocked bot: [Time and events](./time).
- Commands, replies, several dialogs at once: [Where a message goes](./routing).
- The reference: [the readme of the package](/dialogs/packages/dialogs).
