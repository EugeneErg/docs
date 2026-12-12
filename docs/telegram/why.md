# Why this client

Most Telegram libraries for PHP are thin wrappers: a method per API call and an array of parameters. The Bot API documentation then becomes your type system. You find out that callback data may not exceed 64 bytes, that a pay button must come first, or that `parse_mode` and `entities` exclude each other only when Telegram answers `400 Bad Request` in production.

This client moves those rules into the types:

```php
$bot->send(
    new PhotoMessage(LocalFile::fromPath('/tmp/cat.jpg'), MessageText::html('<b>Cat</b>'), spoiler: true),
    to: 42,
    markup: InlineKeyboard::singleButton(new CallbackButton('More', 'more')),
);
```

- **Invariants in the types.** A button does exactly one thing; pay and game buttons can only come first; callback data is 1–64 bytes; a video note cannot be sent by URL (`FileId|LocalFile`); an album has 2–10 items and audio goes only with audio; text is either markup or entities, never both.
- **A message is an envelope plus content.** `$message->content instanceof Text` guarantees text; every service event is a class of its own.
- **Nothing is lost.** What the model does not cover yet arrives as `UnsupportedContent` or `UnsupportedUpdate` with the raw data; variants from newer API versions come as `Unknown*`.
- **Completeness under control.** A coverage registry lists every field of every type and method of the Bot API with its status. A new field in the API fails the build until it gets one, and a daily workflow opens a pull request when Telegram publishes a new version.
- **Short, but never ambiguous.** A primitive is accepted only where it has one meaning: an `int` recipient is a chat id, a string in a text is plain text, a string in a button is a URL or callback data. A username, a file, markup or a duration needs its value object.
- **No hidden waiting.** Nothing is retried unless you ask: errors are thrown at once with what you need to decide, and `RequestNotSentException` tells you a retry is safe. Opt-in retries repeat only what cannot send a message twice. The token never reaches logs or exceptions.

How it compares with phptg/bot-api, Nutgram, php-telegram-bot/core and irazasyed/telegram-bot-sdk, row by row: [Comparison](/telegram/comparison).

## When not to use it

- **You only need one or two calls.** A `curl` to `sendMessage` is shorter than any library.
- **You want a bot framework.** This is a client: it sends, receives and models. Conversations, state machines, middleware and storage are up to your application or framework; updates arrive as PSR-14 events, so they plug into whatever dispatcher you already use.

The decisions behind the design, with the alternatives that were rejected, are in [`docs/decisions.md`](https://github.com/EugeneErg/TelegramBotApiClient/blob/master/docs/decisions.md) of the repository.
