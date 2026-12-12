# Limits and broadcasting

Telegram limits how fast a bot sends messages ([Bots FAQ](https://core.telegram.org/bots/faq#my-bot-is-hitting-limits-how-do-i-avoid-this)):

| Where | Limit |
|---|---|
| one chat | about one message per second; short bursts pass, longer ones get 429 |
| one group | 20 messages per minute |
| to many users at once | about 30 messages per second |
| with paid broadcasts | up to 1000 messages per second; above the free 30, each message costs 0.1 Stars from the bot's balance |

Paid broadcasts are enabled in @BotFather and need a bot with at least 100,000 Stars and 100,000 monthly active users. Then allow them per message; only messages that are actually sent are charged:

```php
$bot->send($message, $chat, options: new SendOptions(allowPaidBroadcast: true));
```

## What happens over the limit

Telegram answers `429 Too Many Requests` with the time to wait, and the client throws `TooManyRequestsException`:

```php
try {
    $bot->send($message, $chat);
} catch (TooManyRequestsException $e) {
    $e->getRetryAfter()->seconds;   // wait at least this long before sending again
}
```

By default the client does not wait for you (see [Errors](/telegram/errors)). In a short script, `maxAttempts` can make it wait and retry instead; in a web request or a worker, decide yourself.

## Broadcasting to many users

A loop that sends to every user blocks its process for minutes and stops at the first 429. Put the messages in a queue and send them from a worker at a steady pace:

```php
// producer: one job per user
foreach ($subscribers as $chatId) {
    $queue->push(new SendNews($chatId, $newsId));
}

// worker: about 25 messages per second leaves room for the bot's other traffic
$job = $queue->pop();

try {
    $bot->send(TextMessage::html($news->html), $job->chatId);
} catch (TooManyRequestsException $e) {
    $queue->pushLater($job, $e->getRetryAfter()->toInterval());   // Telegram says when
} catch (ForbiddenException) {
    $subscribers->remove($job->chatId);             // the user blocked the bot: stop sending to them
} catch (RequestNotSentException) {
    $queue->pushLater($job, new DateInterval('PT5S'));   // nothing reached Telegram: safe to repeat
}
usleep(40_000);
```

A `DeliveryUnknownException` means the message may have arrived: repeating it may send it twice, so log it rather than requeue it, unless a duplicate is harmless for you.
