# Recipes

Small pieces of a bot, each complete on its own. They assume `$telegram = Telegram::create($token)`, `$bot = $telegram->bot()` and a `ListenerProvider` in `$listeners`, as in [Getting started](/telegram/getting-started).

## /start with a referral code

A link `https://t.me/your_bot?start=ref-42` opens the bot with `/start ref-42`:

```php
$listeners->listen(MessageReceived::class, function (MessageReceived $event) use ($bot, $referrals): void {
    $message = $event->message;

    if ($message->isCommand('start')) {
        $code = $message->command()?->arguments;   // "ref-42", or empty without a code

        if ($code) {
            $referrals->record($code, $message);
        }

        $bot->reply($message, TextMessage::plain('Welcome!'));
    }
});
```

`command()` also tells `/start@your_bot` in a group from a command meant for another bot. See [Text and commands](/telegram/messages#text-and-commands).

## A button under a message

```php
$bot->send(
    TextMessage::plain('Ready?'),
    $chatId,
    markup: InlineKeyboard::singleButton(new CallbackButton('Press me', 'pressed')),
);

$listeners->listen(CallbackQueryReceived::class, function (CallbackQueryReceived $event) use ($bot): void {
    $bot->editText($event->query->message(), 'Pressed');   // in a chat or inline alike
    $bot->answerCallbackQuery($event->query);              // stops the spinner on the button
});
```

Callback data is checked to be 1–64 bytes when the button is made, before anything is sent.

## An answer from a language model, as it is written

In a private chat the answer can grow in front of the user as an animated draft:

```php
$stream = $bot->draft($user, canStop: true);
$stream->thinking();                         // "Thinking…"

$text = '';
foreach ($llm->stream($prompt) as $chunk) {
    $text .= $chunk;
    $stream->show($text);                    // the whole text so far, not the increment
}

$stream->finish(MessageText::markdownV2($text));   // sends the real message
```

See [Streaming drafts](/telegram/messages#streaming-drafts).

## Save the documents users send

```php
$listeners->listen(MessageReceived::class, function (MessageReceived $event) use ($bot): void {
    $content = $event->message->content;

    if ($content instanceof Document) {
        $bot->downloadTo($content->document, '/var/uploads/' . bin2hex(random_bytes(8)));
    }
});
```

Telegram gives bots files up to 20 MB; a larger one fails with an exception, which the error handler of `dispatchAll()` keeps from stopping the bot.

## News to every subscriber

A loop over all users stops at the first `429 Too Many Requests` and blocks its process for minutes. Put one job per user in a queue and send from a worker at about 25 messages per second: on `TooManyRequestsException` put the job back after `getRetryAfter()`, on `ForbiddenException` drop the user, who blocked the bot. The full worker is in [Limits and broadcasting](/telegram/limits#broadcasting-to-many-users).

## A webhook in plain PHP

Once, at deploy:

```php
$secret = WebhookSecret::generate();   // keep it with the token
$bot->setWebhook(new WebhookSettings(new Url('https://example.com/telegram'), $secret));
```

In the endpoint:

```php
$update = $telegram->webhookParser($secret)->parse(
    file_get_contents('php://input'),
    $_SERVER['HTTP_X_TELEGRAM_BOT_API_SECRET_TOKEN'] ?? null,
);
```

A request without the right secret throws `InvalidWebhookRequestException` and never reaches your listeners. Answer the request quickly: never sleep out a `retry_after` in it, or Telegram times out and sends the update again. On Symfony and Laravel the [Symfony](/telegram/packages/telegram-bot-api-client-symfony) and [Laravel](/telegram/packages/telegram-bot-api-client-laravel) packages register the route and turn updates into framework events.

## A send that must not happen twice

```php
try {
    $bot->send($receipt, $chat);
} catch (RequestNotSentException) {
    $bot->send($receipt, $chat);            // nothing reached Telegram: safe to repeat
} catch (DeliveryUnknownException $e) {
    $logger->warning('Receipt maybe sent', ['chat' => $chat, 'error' => $e->getMessage()]);
}
```

Only the built-in cURL client can tell "never left" from "may have arrived"; with another PSR-18 client every network error is a `DeliveryUnknownException`. See [Errors](/telegram/errors).

## A handler under test

```php
$fake = new FakeTelegram();
$handler = new StartHandler($fake->telegram()->bot());

$fake->willFail('sendMessage', 403, 'Forbidden: bot was blocked by the user');

$handler->handle($fake->textMessage('/start ref-42', userId: 5));

self::assertTrue($users->isBlocked(5));
```

The fake takes the place of the HTTP client, so the handler runs through serialization, mapping and errors as in production. See [Testing your bot](/telegram/testing).
