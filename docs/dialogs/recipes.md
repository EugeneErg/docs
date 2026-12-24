# Recipes

## A survey

One step for all the questions; the answers travel in it.

```php
final readonly class AskQuestion implements StepInterface
{
    /** @param list<string> $answers */
    public function __construct(public array $answers = [])
    {
    }

    public static function fromArray(array $data): self
    {
        return new self($data['answers']);
    }

    public function jsonSerialize(): array
    {
        return ['answers' => $this->answers];
    }
}
```

```php
public function answer(Turn $turn): Transition
{
    $answers = [...$turn->step->answers, $turn->message->text ?? ''];

    return count($answers) === 3
        ? new Finish(['answers' => $answers], new Thanks())
        : new Ask(new AskQuestion($answers));
}
```

The channel knows which question is next by the number of answers. A reply to the second question starts again from the second, with the first answer kept. More: [Scenarios and steps](./scenarios).

## Yes or no

A text is no consent: only a button counts.

```php
return match ($turn->message->data['button'] ?? null) {
    'yes' => new Finish(['confirmed' => true], new Done()),
    'no' => new Finish(['confirmed' => false], new Cancelled()),
    default => new Ask($turn->step),
};
```

More: [Buttons](./routing#buttons).

## Ask from the application

```php
$engine->start(new Chat('telegram', $courier->chatId), new Start('take-order', ['order' => $order->id], parallel: true));
$outbox->deliver();
```

The answer comes by the webhook as any other, and `$outcome->dialog->context['order']` tells which order it is about. More: [Several dialogs at once](./routing#several-dialogs-at-once).

## Sign in on a site by a bot

The bot asks "Is it you?" and the site lets the person in. [Auths](/auths/bots) checks who has answered, Dialogs leads the talk, and one class knows both: [the example](https://github.com/EugeneErg/dialogs/tree/main/examples/telegram-sign-in).

## Test a dialog

Give the engine a storage in memory and a channel that writes down what was said:

```php
$this->say('/order');
self::assertEquals(new AskSize(), $this->channel->last());

$this->say('40');
self::assertEquals(new AskAddress('40'), $this->channel->last());
```

Both are [in the tests of the library](https://github.com/EugeneErg/dialogs/tree/v0.2.0/tests/Support), some two hundred lines to copy.
