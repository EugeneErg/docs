# Channels and delivery

A channel sends to one messenger. It knows nothing of what is said:

```php
final readonly class SmsChannel implements ChannelInterface
{
    public function limits(): Limits
    {
        return new Limits(text: 700, buttons: 0, hasLinks: false, hasStyles: false, hasAttachments: false, canEdit: false);
    }

    public function send(Chat $chat, Outgoing $message): Sent|Later|Rejected
    {
        $answer = $this->gateway->send($chat->address, $message->plain());

        return match (true) {
            $answer->isWrongNumber => new Rejected(Reason::Blocked),
            $answer->retryAt !== null => new Later($answer->retryAt),
            default => new Sent($answer->id),
        };
    }

    public function edit(Chat $chat, string $id, Outgoing $message): Sent|Later|Rejected
    {
        return new Rejected(Reason::Invalid); // never called: the limits say so
    }

    public function acknowledge(Chat $chat, string $eventId): void
    {
    }
}
```

An `Outgoing` is exactly one message of the messenger, already within its limits.

- **`Sent`** has the id of the message: by it a reply finds its question.
- **`Later`**: the messenger asks to wait. Other chats do not wait.
- **`Rejected`**: there is no sense to try again. The scenario [is told](./time#a-question-that-has-not-come).
- **An exception**: nobody knows whether it has come. It is sent again, for a day.

[A channel for Telegram](https://github.com/EugeneErg/dialogs/blob/main/examples/telegram-sign-in/src/Telegram/TelegramChannel.php) with buttons and styles is in the example.

## What comes from a messenger

`ReceiverInterface` reads a webhook into events. One request may bring several:

```php
new Incoming(
    chat: new Chat('telegram', '42'),
    eventId: 'message-17',               // one that comes twice is handled once
    person: '42',
    sentAt: new DateTimeImmutable('@1767225600'),
    parts: [new Text('Main street, 5')],
    messageId: '17',
    replyTo: '16',
    language: 'en',
);
```

A press of a button has `button`, the mark the channel was given, and no `messageId`. A mark is at most 29 bytes and cannot be guessed.

Check that it is the messenger who has sent the request, and throw `ForgedRequestException` if it is not: the library believes what you give it.

## Saved first, sent after

`Engine` sends nothing. It saves the message in the transaction of the dialog, and `Outbox` sends it:

```php
$engine->receive($message);
$outbox->answer($message);   // right now, to this chat
```

```php
$outbox->deliver();          // every minute: what a failure has left
```

- **The network fails:** the message goes again after a minute, and the later ones of the chat wait for it. Other chats do not. The exceptions are in `Delivery::$exceptions`, for a log.
- **It fails in the middle of a long text:** the parts that have gone are not sent again.
- **The process dies between sending and marking it sent:** the person gets it twice. No sender without the help of the messenger can do better; the library prefers twice to never.

Sending longer than a minute needs a longer lease, or another worker takes the message too:

```php
new Outbox($engine, $storage, $channels, $clock, lease: new DateInterval('PT5M'));
```

## A scenario that fails

A method throws: all is rolled back, `receive()` throws too, and the messenger repeats the webhook. After the third failure the event is put aside with `OutcomeStatus::Failed` and the last exception, so that one bad message does not lock the bot for ever. The dialog stays on its question.

## Several messengers

```php
new Outbox($engine, $storage, ['telegram' => $telegram, 'sms' => $sms], $clock);
```

The name is that of `Chat::$channel`. Scenarios do not change.
