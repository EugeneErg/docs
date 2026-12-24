# Telegram

`eugene-erg/dialogs-telegram` is a channel for a bot of Telegram and a reader of its updates. It works through [our client of the Bot API](/telegram/).

```bash
composer require eugene-erg/dialogs-telegram nyholm/psr7
```

`nyholm/psr7` makes the requests of the client. Leave it out if your project has another implementation of PSR-17, that of Guzzle or Laminas for example.

```php
use EugeneErg\DialogsTelegram\{TelegramChannel, TelegramReceiver, UpdateReader};
use EugeneErg\TelegramBotApiClient\Domain\Update\Webhook\WebhookSecret;
use EugeneErg\TelegramBotApiClient\Telegram;

$telegram = Telegram::create(getenv('TELEGRAM_BOT_TOKEN'));
$receiver = new TelegramReceiver($telegram, new WebhookSecret($secret), new UpdateReader($clock, '@my_bot'));
$channel = new TelegramChannel($telegram->bot(), $clock);

$engine = new Engine($scenarios, $storage, $clock, $router);
$outbox = new Outbox($engine, $storage, ['telegram' => $channel], $clock);

foreach ($receiver->read($request) as $message) {
    $engine->receive($message);
    $outbox->answer($message);
}
```

`$secret` is the one you give to `setWebhook()`. A request without it is a `ForgedRequestException`: answer 403.

## What a person sends

| In Telegram | In a scenario |
|---|---|
| a text, a button | [an answer](./scenarios#answers) |
| a photo, a video, a voice, a document | `Files` with an id: `$telegram->bot()->download(new FileId($file->id))` |
| an album | one answer |
| a contact, a place | `Contact`, `Location` |
| a sticker, a poll, a venue | the class of the client |
| `/start CODE` | [a dialog prepared by a link](./routing#a-link-that-begins-a-dialog) |

Telegram sends an album as several messages. The first is the answer. The rest go to the step only if it has a method for `Files`, so a step that gathers photos gets them all, and any other question is not repeated after each photo.

## A button that shares a phone

Dialogs know no such button. Give it to the channel by the name of the step:

```php
new TelegramChannel($telegram->bot(), $clock, fn (string $name, Chat $chat): ?ReplyMarkup => match ($name) {
    'order.phone' => new ReplyKeyboard([[new RequestContactButton('Share my phone')]], oneTime: true),
    'order.address' => new RemoveKeyboard(),
    default => null,
});
```

```php
public function phone(AskPhone $step, Contact $contact, Turn $turn): AskAddress|Repeat
{
    // a person may send a contact of somebody else
    return $contact->person === $turn->person ? new AskAddress($contact->phone) : new Repeat('Is it your phone?');
}
```

## Groups

- Give `UpdateReader` the username of the bot: `/order@my_bot` becomes `/order`, and commands to other bots are left out.
- A bot in the privacy mode hears only commands and replies to it. Ask by buttons, or turn the mode off in @BotFather.
- A topic of a forum is a chat of its own, with an address like `-1001234/17`.

## Trying it on a real bot

```bash
git clone https://github.com/EugeneErg/dialogs-telegram && cd dialogs-telegram && composer install
TELEGRAM_BOT_TOKEN=123:abc php examples/check.php
```

It asks six questions in the bot and says what is wrong. Take a bot made for tests. In your own tests [FakeTelegram](/telegram/testing) of the client stands in for Telegram.
