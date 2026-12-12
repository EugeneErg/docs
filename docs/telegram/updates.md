# Receiving updates

## Long polling and events (PSR-14)

```php
use EugeneErg\TelegramBotApiClient\Application\Update\UpdateDispatcher;
use EugeneErg\TelegramBotApiClient\Domain\Update\{MessageReceived, CallbackQueryReceived, MessageEvent, Update};
use EugeneErg\TelegramBotApiClient\Infrastructure\Event\{EventDispatcher, ListenerProvider};

$telegram = Telegram::create($token);
$bot = $telegram->bot();

$listeners = (new ListenerProvider())
    ->listen(MessageReceived::class, function (MessageReceived $event) use ($bot): void {
        $message = $event->message;

        if ($message->isCommand('start')) {
            $bot->reply($message, new TextMessage('Hi! Arguments: ' . $message->command()?->arguments));
        }
    })
    ->listen(CallbackQueryReceived::class, function (CallbackQueryReceived $event) use ($bot): void {
        $bot->editText($event->query->message(), 'Pressed');   // the message with the button, in a chat or inline
        $bot->answerCallbackQuery($event->query);
    });

(new UpdateDispatcher(new EventDispatcher($listeners)))->dispatchAll(
    $telegram->longPolling()->listen(),
    fn(Throwable $error, Update $update) => $logger->error($error->getMessage(), ['update' => $update->id->value]),
);
```

The second argument of `dispatchAll()` is an error handler. Without it, the first exception in a listener (the user blocked the bot, a file is over 20 MB) stops the loop, and the unhandled update comes again after a restart and stops the bot again. With a handler the error goes to it, the update counts as handled and the loop goes on; to stop anyway, throw from the handler.

A complete example is [`examples/bot.php`](https://github.com/EugeneErg/TelegramBotApiClient/blob/master/examples/bot.php): commands, a counter on inline buttons, sending and downloading files.

The built-in `ListenerProvider` and `EventDispatcher` are a minimal PSR-14 implementation; in a framework, pass its dispatcher instead. You can listen to interfaces: `MessageEvent` catches new and edited messages and channel posts alike.

`LongPolling::listen()` confirms an update only after it has been handled (if handling fails, it comes again) and waits out flood control and temporary errors; `poll()` returns a single batch.

## Updates the model does not cover

An update of a kind this version does not know, or a known kind whose content does not fit the model (a chat member status from a newer Bot API, say), arrives as `UnsupportedUpdate` with the raw data. It never stops the stream: the offset moves on and the updates after it are handled.

```php
$listeners->listen(UnsupportedUpdate::class, function (UnsupportedUpdate $event) use ($logger): void {
    // reason is null for an unknown kind, and says what broke for a known one
    $logger->warning('Unsupported update', ['type' => $event->type, 'reason' => $event->reason, 'data' => $event->data]);
});
```

## Webhooks

```php
use EugeneErg\TelegramBotApiClient\Application\Update\WebhookRequestParser;
use EugeneErg\TelegramBotApiClient\Domain\Update\Webhook\{WebhookSecret, WebhookSettings};

$secret = WebhookSecret::generate();
$bot->setWebhook(new WebhookSettings(new Url('https://example.com/telegram'), $secret));

$update = $telegram->webhookParser($secret)->parse(
    file_get_contents('php://input'),
    $_SERVER['HTTP_X_TELEGRAM_BOT_API_SECRET_TOKEN'] ?? null,
);
```

With a secret the parser checks the `X-Telegram-Bot-Api-Secret-Token` header and throws `InvalidWebhookRequestException` on a mismatch, so a request that does not come from Telegram never reaches your listeners.
