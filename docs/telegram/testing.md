# Testing your bot

`FakeTelegram` is Telegram without the network. It answers every Bot API call with a plausible result, records what your code called, and can be told to answer differently or fail:

```php
use EugeneErg\TelegramBotApiClient\Testing\FakeTelegram;

$fake = new FakeTelegram();
$handler = new StartHandler($fake->telegram()->bot());

$handler->handle($fake->textMessage('/start ref-42'));

self::assertSame('Welcome!', $fake->lastCall('sendMessage')->parameter('text'));
```

It takes the place of the HTTP client, so your code goes through the whole library as in production: serialization, mapping, errors. Nothing in your code needs to know it is under test.

## What was called

```php
$fake->calls();                       // every call, in order
$fake->calls('sendMessage');          // the calls of one method
$call = $fake->lastCall('sendPhoto');

$call->parameters;                    // wire names and values, as in the Bot API documentation
$call->parameter('caption');
$call->upload('photo')->contents;     // a file sent from LocalFile
```

## Answers

By default every method gets a result generated from the Bot API schema, with the values you sent echoed back where Telegram would: the chat, the text, the caption, the id of an edited message. To control an answer:

```php
$fake->willReturn('getChatMember', ['status' => 'administrator', 'user' => ['id' => 7]]);   // partial objects are completed
$fake->willFail('sendMessage', 403, 'Forbidden: bot was blocked by the user');               // throws ForbiddenException
$fake->willFail('sendMessage', 429, 'Too Many Requests', retryAfter: 5);                     // throws TooManyRequestsException
$fake->withFile('file-id', 'contents');                                                      // for Bot::download()
```

Each `willReturn()` and `willFail()` answers one call; queue several for several calls.

## Updates

Build incoming updates for your handlers from partial data; everything you leave out is filled in:

```php
$fake->textMessage('/start', userId: 5);                 // a command in a private chat
$fake->callbackQuery('count:1');                         // a press of an inline button
$fake->update(['edited_message' => ['text' => 'fixed']]);
```

`FakeTelegram::TOKEN` is the token the fake client uses, if your code needs one.
