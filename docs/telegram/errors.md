# Errors

Every exception implements `Exception\TelegramExceptionInterface`; temporary ones also implement `RetryableExceptionInterface`.

| Exception | When |
|---|---|
| `BadRequestException`, `UnauthorizedException`, `ForbiddenException`, `NotFoundException`, `ConflictException` | the API answered with the matching error code |
| `TooManyRequestsException` | flood control; `getRetryAfter(): Duration` (`->seconds`, `->toInterval()`) |
| `ChatMigratedException` | a group became a supergroup; `getMigrateToChatId(): ChatId` |
| `ServerErrorException` | 5xx |
| `TransportException` → `RequestNotSentException` | the request never left (DNS, connection, TLS): repeating it is safe |
| `TransportException` → `DeliveryUnknownException` | the request was or may have been sent, but no answer came (a reset, a timeout): Telegram may have processed it, so repeating a send may duplicate the message |
| `TransportException` → `DownloadFailedException` | a file could not be downloaded: the local file is missing or the server answered with an error |
| `MappingException`, `HydrationException` | the answer does not match the model |
| `InvalidArgumentException` | a value breaks a rule of the Bot API; thrown when the object is created, before any request |

Only the built-in cURL client can tell "never left" from "may have arrived". With another PSR-18 client a network error is always a `DeliveryUnknownException`.

## Retries

By default the client retries nothing and never sleeps: an error is thrown at once, and the exception tells you what you need to decide. Whether to wait, queue the message for later or give up is your application's call. In a webhook handler, for instance, sleeping out a `retry_after` of tens of seconds would hold the HTTP request until Telegram times out and sends the update again.

```php
try {
    $bot->send($message, $chat);
} catch (TooManyRequestsException $e) {
    $queue->later($message, $chat, $e->getRetryAfter()->toInterval());   // flood control: try again after this interval
} catch (RequestNotSentException) {
    $bot->send($message, $chat);                            // nothing reached Telegram: safe to repeat
} catch (DeliveryUnknownException $e) {
    $logger->warning('Maybe sent', ['error' => $e->getMessage()]);   // repeating might send it twice
}
```

For scripts where waiting is fine, retries can be turned on with `maxAttempts` (see [Configuration](/telegram/configuration)). The client then repeats only what is safe:

| | reading methods (`get*`) | everything else |
|---|---|---|
| 429 Too Many Requests | retried after `retry_after` | retried after `retry_after` |
| 5xx, network errors | retried after a short pause | thrown: a send must not happen twice |

It stops after `maxAttempts` tries in all and then throws. An HTTP client cannot make this choice for you: every Bot API method is a POST, so `getMe` and `sendMessage` look the same to it, and `retry_after` comes in the body of the response.

`LongPolling::listen()` waits out flood control and temporary errors on its own whatever `maxAttempts` is: it is a loop you run precisely to wait for updates.

## Errors in update listeners

An exception in a listener stops `UpdateDispatcher::dispatchAll()` unless you give it an error handler; see [Receiving updates](/telegram/updates).
