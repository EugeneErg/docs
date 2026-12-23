# Channels and delivery

A channel makes a message out of a step and sends it. All the texts are here.

```php
final readonly class TelegramChannel implements ChannelInterface
{
    public function send(Chat $chat, StepInterface $step, ?string $replyTo): string
    {
        $text = match (true) {
            $step instanceof AskSize => 'What size, 30 or 40?',
            $step instanceof AskAddress => "A pizza of {$step->size} cm. Where to?",
        };

        try {
            return (string) $this->telegram->sendMessage($chat->address, $text, $replyTo);
        } catch (BotWasBlocked $exception) {
            throw new UndeliverableException('The bot is blocked.', previous: $exception);
        }
    }
}
```

It returns the id of the message in the messenger: by it a reply finds its question.

## Saved first, sent after

`Engine` sends nothing. It writes the message in the transaction of the dialog, and `Outbox` sends it:

```php
$engine->receive($message);
$outbox->deliver($chat); // this chat, right now
```

```php
$outbox->deliver();      // every minute, by a scheduler: what a failure has left
```

- **The network fails:** the exception reaches you, the message is sent again after a minute, and the later ones of the chat wait for it.
- **`UndeliverableException`:** the message is given up, the rest go on.
- **The process dies between sending and marking it sent:** the person gets it twice. No sender without the help of the messenger can do better; the library prefers twice to never.

Sending longer than a minute needs a longer lease, or another worker takes the message too:

```php
new Outbox($storage, $scenarios, $channels, $clock, lease: new DateInterval('PT5M'));
```

## Several messengers

```php
new Outbox($storage, $scenarios, ['telegram' => $telegram, 'whatsapp' => $whatsapp], $clock);
```

The name is that of `Chat::$channel`. Scenarios do not change.

## Before `receive()`

Check that the webhook comes from the messenger. The library believes what you give it.
