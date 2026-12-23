# Getting started

## Install

```bash
composer require eugene-erg/dialogs
```

PHP 8.3 or newer and a [PSR-20](https://www.php-fig.org/psr/psr-20/) clock, for example `symfony/clock`. Until 1.0 a minor version may change what is public.

## A step

A step is a question and its data. It has no text: the texts live in the channel.

```php
use EugeneErg\Dialogs\Scenario\StepInterface;

final readonly class AskSize implements StepInterface
{
    public static function fromArray(array $data): self
    {
        return new self();
    }

    public function jsonSerialize(): array
    {
        return [];
    }
}

final readonly class AskAddress implements StepInterface
{
    public function __construct(public string $size)
    {
    }

    public static function fromArray(array $data): self
    {
        return new self($data['size']);
    }

    public function jsonSerialize(): array
    {
        return ['size' => $this->size];
    }
}
```

## A scenario

```php
use EugeneErg\Dialogs\Chat;
use EugeneErg\Dialogs\Scenario\{Ask, Finish, ScenarioInterface, Transition, Turn};

final readonly class PizzaScenario implements ScenarioInterface
{
    public static function steps(): array
    {
        return ['size' => AskSize::class, 'address' => AskAddress::class];
    }

    public function start(Chat $chat, array $context): Transition
    {
        return new Ask(new AskSize());
    }

    public function answer(Turn $turn): Transition
    {
        $text = $turn->message->text ?? '';

        if ($turn->step instanceof AskAddress) {
            return new Finish(['size' => $turn->step->size, 'address' => $text]);
        }

        return in_array($text, ['30', '40'], true) ? new Ask(new AskAddress($text)) : new Ask(new AskSize());
    }
}
```

What the person has chosen travels in the next step: the scenario itself remembers nothing.

## Run it

A router says which message starts what:

```php
use EugeneErg\Dialogs\{IncomingMessage, RouterInterface, Start};

final readonly class Router implements RouterInterface
{
    public function command(IncomingMessage $message): ?Start
    {
        return $message->text === '/order' ? new Start('pizza') : null;
    }

    public function fallback(IncomingMessage $message): ?Start
    {
        return null;
    }
}
```

```php
use EugeneErg\Dialogs\{Engine, OutcomeStatus};
use EugeneErg\Dialogs\Outbox\Outbox;
use EugeneErg\Dialogs\Scenario\Scenarios;

$scenarios = new Scenarios(['pizza' => new PizzaScenario()]);
$engine = new Engine($scenarios, $storage, new Router(), $clock);
$outbox = new Outbox($storage, $scenarios, ['telegram' => $telegramChannel], $clock);

// a webhook
$chat = new Chat('telegram', (string) $chatId);
$outcome = $engine->receive(new IncomingMessage($chat, (string) $messageId, $clock->now(), $text));
$outbox->deliver($chat);

if ($outcome->status === OutcomeStatus::Finished) {
    $orders->create($outcome->dialog->result); // ['size' => '40', 'address' => …]
}
```

`$telegramChannel` is [a channel](./channels), `$storage` is [a storage](./storage). To see them at work, run [the example](https://github.com/EugeneErg/dialogs/tree/main/examples/telegram-sign-in).

## Next

- Wrong answers, going back, handing over to another script: [Scenarios and steps](./scenarios).
- Commands, replies, several dialogs at once: [Where a message goes](./routing).
- Texts, buttons, failures of the network: [Channels and delivery](./channels).
- What to keep and how to lock: [Storage](./storage).
- The reference: [the readme of the package](/dialogs/packages/dialogs).
