# Configuration

```php
$telegram = Telegram::create(
    $token,
    httpClient: $anyPsr18Client,        // its timeout must be longer than the long polling timeout (25 s)
    logger: $psr3Logger,
    baseUrl: 'http://localhost:8081',   // your own Bot API server
    testEnvironment: true,
    allowLocalFiles: true,              // the server runs with --local
    maxAttempts: 3,                     // opt in to retries; 1 (no retries) by default
);
```

- Without `httpClient`, the built-in cURL client is used when `ext-curl` is loaded; otherwise `php-http/discovery` finds an installed PSR-18 client.
- `maxAttempts` turns on retries of what is safe to repeat: a 429 after the time Telegram asks for, 5xx and network errors only for reading methods (`get*`). By default it is 1: the client never retries and never sleeps. See [Errors](/telegram/errors).
- The token is redacted from every log line and exception message.

## Asynchronous use

PSR-18 is synchronous by contract, but a fiber-based client suspends only the fiber that made the request, so the library runs inside an event loop as is: a test in the library checks that requests from different fibers are in flight at the same time. The only waiting the library does itself, after a 429 in `LongPolling` or between opt-in retries, goes through `Sleeper`: pass one that suspends instead of blocking.

With [AMPHP](https://amphp.org/) (`composer require amphp/http-client-psr7 nyholm/psr7`):

```php
use Amp\Http\Client\HttpClientBuilder;
use Amp\Http\Client\Psr7\{PsrAdapter, PsrHttpClient};
use EugeneErg\TelegramBotApiClient\Application\Port\Sleeper;
use Nyholm\Psr7\Factory\Psr17Factory;
use function Amp\{async, delay};
use function Amp\Future\await;

final class AmpSleeper implements Sleeper
{
    public function sleep(DateInterval $interval): void
    {
        $now = new DateTimeImmutable();
        delay((float) $now->add($interval)->format('U.u') - (float) $now->format('U.u'));
    }
}

$psr17 = new Psr17Factory();
$telegram = Telegram::create(
    $token,
    httpClient: new PsrHttpClient(HttpClientBuilder::buildDefault(), new PsrAdapter($psr17, $psr17)),
    requestFactory: $psr17,
    streamFactory: $psr17,
    sleeper: new AmpSleeper(),
);
$bot = $telegram->bot();

// three messages at once
await([
    async(fn() => $bot->send(TextMessage::plain('one'), $chat)),
    async(fn() => $bot->send(TextMessage::plain('two'), $chat)),
    async(fn() => $bot->send(TextMessage::plain('three'), $chat)),
]);
```

Reading a local file for an upload (`LocalFile`) and downloading from a local Bot API server still read the disk synchronously.
