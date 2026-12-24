# Where a message goes

The rules, in this order:

1. **It has come before**: nowhere, `OutcomeStatus::Duplicate`.
2. **It has a code of [an invitation](#a-link-that-begins-a-dialog)**: its dialog begins.
3. **`RouterInterface::command()`** gives an `Open`: a new dialog, whatever goes on.
4. **It replies to a question or presses its button**: to that dialog, even a month later.
5. **It replies to a dialog that is over**: to `RouterInterface::reply()`, with the result of that dialog.
6. **There is a dialog that has asked less than a day ago**: to the last of them.
7. **`RouterInterface::other()`** gives an `Open`: a new dialog. Else nowhere, `OutcomeStatus::Ignored`.

## Commands

```php
public function command(Incoming $message): ?Open
{
    return match ($message->text()) {
        '/order' => new Open(new PizzaStart(7)),
        '/help' => new Open(new HelpStart(), Mode::Interrupt),
        default => null,
    };
}
```

What becomes of the dialog that goes on:

| | |
|---|---|
| `Mode::Replace` | it is closed; this is the default |
| `Mode::Interrupt` | it waits, and then asks its question again |
| `Mode::Beside` | it goes on too; a text goes to the one that was the last to ask |

The router must only decide: it may be called twice for one message.

## A reply to a dialog that is over

"Your order 5 is being cooked", and the person replies to it: "cancel it". The result of that dialog tells what it is about:

```php
public function reply(ResultInterface $about, Incoming $message): ?Open
{
    return $about instanceof Ordered ? new Open(new SupportStart($about->order)) : null;
}
```

## A question in the middle of an order

In the middle of an order the person asks "do you have parking?". A step that is not for any text gives it away:

```php
public function other(AskSize $step, Unclear $unclear): Pass
{
    return new Pass();
}
```

`RouterInterface::other()` starts a scenario for it, and then the order asks its question again. If the router knows nothing either, the question is asked at once.

## The application speaks first

```php
$engine->start(new Chat('telegram', $chatId), new ReviewStart(5), person: $chatId, user: $userId);
$outbox->deliver();
```

It goes beside other dialogs of the chat. Without a person anybody in the chat may answer.

In a group a dialog belongs to the person who has begun it: texts and presses of the others do not get there.

## A link that begins a dialog

A bot in Telegram cannot write first. A site may give a link, and the dialog begins with what the site knows:

```php
$code = $engine->invite(new PizzaStart(7), new DateInterval('PT1H'));
$url = 'https://t.me/your_bot?start=' . $code;
```

The channel puts the code of `/start` into `Incoming::$invitation`; that of [Telegram](./telegram) does. It works once; the database has only its hash. It is **not a sign-in**: a link may be sent to another, so put nothing personal there. For a sign-in see [Auths](/auths/bots).

## Who writes

```php
final readonly class Users implements UsersInterface
{
    public function userOf(Chat $chat, string $person): ?string
    {
        return $this->accounts->findByMessenger($chat->channel, $person)?->id;
    }
}
```

The user is remembered with the dialog and comes in `Turn::$user`. While there is none, you are asked at every message: the person may sign in in the middle of a talk.

## Forgotten dialogs

After a day without an answer a dialog takes no texts of the chat: a "hello" next month is not the address of a delivery. Its buttons and replies to it still work.

```php
new Engine($scenarios, $storage, $clock, $router, idle: new DateInterval('PT1H'));
```
