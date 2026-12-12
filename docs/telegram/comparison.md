---
aside: false
pageClass: comparison-page
---

# Comparison

How this client differs from the PHP libraries you are most likely to consider. Everything below was checked in their source code, not taken from their readmes, **as of December 4, 2026**. Libraries change, so check the links before you decide; corrections are welcome as a pull request.

| | **This client** | [phptg/bot-api](https://github.com/phptg/bot-api) | [Nutgram](https://github.com/nutgram/nutgram) | [php-telegram-bot/core](https://github.com/php-telegram-bot/core) | [irazasyed/telegram-bot-sdk](https://github.com/irazasyed/telegram-bot-sdk) |
|---|---|---|---|---|---|
| What it is | a client with a domain model | a client, typed 1:1 with the API | a bot framework | a bot framework | an SDK, Laravel-oriented |
| Bot API version | 10.5 | 10.5 | 10.5 | 7.1 (declared) | not declared; no dedicated methods after 7.0 (`sendPaidMedia`, `sendGift`, checklists…) |
| Objects | domain model: content classes, value objects, enums | typed classes mirroring the API | typed classes mirroring the API | entity classes | magic objects (`__get`, `@property` hints) |
| API rules checked before the request | yes, in constructors: button kinds, 1–64 byte callback data, album size… | no: fields mirror the API | no: limits are documented, not enforced | no | no |
| API errors | an exception per error code | a `FailResult` value | an exception | a `ServerResponse` value | an exception |
| 429 Too Many Requests | thrown with `getRetryAfter()`; retried after it if you opt in | returned with `retryAfter` | not retried; a rate limiter throttles sending | an optional request limiter (needs MySQL) | not retried |
| 5xx and network errors | thrown; `RequestNotSentException` vs `DeliveryUnknownException` tells whether a retry is safe; opt-in retries for reading methods only | returned | thrown | returned | thrown |
| HTTP | any PSR-18 client, a built-in cURL one; asynchronous with a fiber-based PSR-18 client (AMPHP, ReactPHP) | cURL, native PHP streams, PSR-18, AMPHP (async) | Guzzle | Guzzle | Guzzle |
| Runtime dependencies | PSR interfaces and `php-http/discovery` (finds the HTTP client you have) | none | Guzzle, parts of Laravel, a hydrator… | Guzzle, `psr/log` | Guzzle, `illuminate/support`, `league/event` |
| Handlers, middleware, conversations | no: updates are PSR-14 events; [Symfony](/telegram/packages/telegram-bot-api-client-symfony) and [Laravel](/telegram/packages/telegram-bot-api-client-laravel) packages dispatch them to the framework's listeners | no | yes, plus Laravel and Symfony integrations | commands and conversations (MySQL) | commands, Laravel integration |
| Tools for testing your bot | yes (`FakeTelegram`) | no | yes (`FakeNutgram`) | no | no |
| Mini App `initData` validation | yes, with a required maximum age | no | yes | no | no |
| Static analysis | PHPStan max with strict rules | PHPStan max | PHPStan level 5 | PHPStan level 5 | none configured |
| Mutation testing | nightly, 100% of mutants killed (the build fails below that); the few that cannot change behaviour are marked in the code with the reason | yes, 100% of covered mutants killed | no | no | no |
| Compatibility | 1.0, semver; every pull request checked for breaks (Roave BC check), `@internal` marks what is not covered | 0.25: still 0.x, any minor release may break | 5.x, semver | 0.85: still 0.x, breaks listed in a wiki | 3.16, "rarely" breaks |
| Minimum PHP | 8.2 | 8.2 | 8.4 | 8.1 | 8.0 |
| License | MIT | BSD-3-Clause | MIT | MIT | BSD-3-Clause |

## When to pick this client

- you want mistakes caught when you build a message, not by a `400 Bad Request` in production;
- you want a model to program against (`$message->content instanceof Photo`), not arrays or a mirror of the wire format;
- you care about what happens on failures: nothing is retried behind your back, and the exception tells you whether a message may have been sent;
- you already have a framework or a queue and need a client that plugs into it through PSR interfaces.

## When to pick something else

- **You want a framework.** Handlers, middleware and conversations are what [Nutgram](https://nutgram.dev/) is for; this client stops at sending, receiving and modelling, and its [Symfony](/telegram/packages/telegram-bot-api-client-symfony) and [Laravel](/telegram/packages/telegram-bot-api-client-laravel) packages only wire those into the framework.
- **You want the API exactly as documented, with zero dependencies, or asynchronously.** [phptg/bot-api](https://github.com/phptg/bot-api) mirrors the Bot API one to one, depends on nothing and has an AMPHP transport; it keeps up with new Bot API versions as quickly as this client does.
- **You need maturity.** This client is young and has no large users yet; Nutgram, php-telegram-bot and the Telegram Bot SDK have years of production use behind them.

