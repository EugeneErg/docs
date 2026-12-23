# Where a message goes

The rules, in this order:

1. **It has come before**: nowhere, `OutcomeStatus::Duplicate`.
2. **`RouterInterface::command()`** gives a `Start`: a new dialog, whatever goes on.
3. **It replies to a question of an active dialog**, or presses its button: to that dialog.
4. **There is an active dialog**, changed less than a day ago: to the last changed one.
5. **`RouterInterface::fallback()`** gives a `Start`: a new dialog.
6. Nowhere, `OutcomeStatus::Ignored`.

## Commands

```php
public function command(IncomingMessage $message): ?Start
{
    return match ($message->text) {
        '/order' => new Start('pizza'),
        '/cancel' => new Start('goodbye'),
        default => null,
    };
}
```

A new dialog cancels the others of the chat. So "/cancel" is a scenario of one line that finishes at once:

```php
public function start(Chat $chat, array $context): Transition
{
    return new Finish(farewell: new Cancelled());
}
```

## Several dialogs at once

A question of your application must not break an order the person is in the middle of:

```php
$engine->start($chat, new Start('confirm-delivery', ['order' => 5], parallel: true));
$outbox->deliver($chat);
```

The next message goes to the new dialog. When it ends, the order goes on with the message after it. A reply to a question of either goes to that one at once.

## Forgotten dialogs

After a day without an answer a dialog takes no messages of the chat: a "hello" next month is not the address of a delivery. A reply to the question itself, or a press of its button, still reaches it.

```php
new Engine($scenarios, $storage, $router, $clock, idle: new DateInterval('PT1H'));
```

## Buttons

A press is a message: what is pressed in `data`, and the message with the button in `replyTo`.

```php
new IncomingMessage(
    chat: $chat,
    id: 'press-' . $callback['id'],
    sentAt: $clock->now(),
    replyTo: (string) $callback['message']['message_id'],
    data: ['button' => $callback['data']],
);
```

The scenario reads `$turn->message->data['button']`. The ids of messages and presses must not be the same, hence the prefix. As such an id is no message in the messenger, do not use `asReply: true` for an answer to a press.
