# Getting started

## Install

```bash
composer require eugeneerg/telegram-bot-api-client nyholm/psr7
```

`nyholm/psr7` makes the requests. Leave it out if your project has another implementation of PSR-17, that of Guzzle or Laminas for example: it is found by `php-http/discovery`.

PHP 8.2+ with `ext-json` and `ext-mbstring`. The built-in HTTP client needs `ext-curl`; without it any PSR-18 client works (Guzzle, Symfony HttpClient), found by `php-http/discovery`.

Get a token from [@BotFather](https://t.me/BotFather) and keep it out of your code, for example in an environment variable.

## Send a message

```php
use EugeneErg\TelegramBotApiClient\Telegram;
use EugeneErg\TelegramBotApiClient\Domain\Message\Outgoing\TextMessage;

$bot = Telegram::create(getenv('TELEGRAM_BOT_TOKEN'))->bot();

$bot->send(TextMessage::plain('Hello!'), 42);   // 42 is a chat id
```

A plain string is plain text: `<b>` is sent as is. Markup is explicit: `TextMessage::html('<b>Hello</b>')`. See [Messages](/telegram/messages).

## Answer updates

```php
use EugeneErg\TelegramBotApiClient\Application\Update\UpdateDispatcher;
use EugeneErg\TelegramBotApiClient\Domain\Update\{MessageReceived, Update};
use EugeneErg\TelegramBotApiClient\Infrastructure\Event\{EventDispatcher, ListenerProvider};

$telegram = Telegram::create(getenv('TELEGRAM_BOT_TOKEN'));
$bot = $telegram->bot();

$listeners = (new ListenerProvider())->listen(MessageReceived::class, function (MessageReceived $event) use ($bot): void {
    if ($event->message->isCommand('start')) {
        $bot->reply($event->message, TextMessage::plain('Hi!'));
    }
});

(new UpdateDispatcher(new EventDispatcher($listeners)))->dispatchAll(
    $telegram->longPolling()->listen(),
    fn(Throwable $error, Update $update) => error_log("Update {$update->id->value}: {$error->getMessage()}"),
);
```

Every kind of update is an event class (`MessageReceived`, `CallbackQueryReceived`, `InlineQueryReceived`…). The second argument of `dispatchAll()` keeps one failing update from stopping the bot. Webhooks work too: see [Receiving updates](/telegram/updates).

## A complete example

[`examples/bot.php`](https://github.com/EugeneErg/TelegramBotApiClient/blob/master/examples/bot.php) is a small bot with commands, a counter on inline buttons, sending a generated file and downloading the documents users send:

```bash
TELEGRAM_BOT_TOKEN=123:abc php examples/bot.php
```

## Anything not in the model

The whole Bot API is available through the domain model. If you still need the wire level, for example right after Telegram adds a method, the client generated one to one from the specification is one call away:

```php
$telegram->raw()->getMe();
```

## Next

- [Messages](/telegram/messages): text, media, albums, keyboards, polls and the rest.
- [Receiving updates](/telegram/updates): long polling, events, webhooks.
- [Errors](/telegram/errors) and [limits](/telegram/limits): what fails and what to retry.
- [Recipes](/telegram/recipes): small complete bots and common tasks.
