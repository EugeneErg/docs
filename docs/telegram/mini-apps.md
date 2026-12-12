# Mini Apps

A Mini App sends `Telegram.WebApp.initData` to your server to say who the user is. Anyone can send such a request, so check Telegram's signature before you trust it:

```php
use EugeneErg\TelegramBotApiClient\Domain\Shared\Duration;

$data = $telegram->initDataValidator()->validate($initData, maxAge: Duration::minutes(60));

$userId = $data->user?->id;          // checked: it really is this Telegram user
$start = $data->startParam;           // the startapp parameter of the link, if any
```

`validate()` throws `InvalidInitDataException` when the data is malformed, not signed by Telegram for this bot, or older than `maxAge`. The maximum age has no default: data that never expires can be replayed, so pass `null` only if replaying it is harmless.

## Without the bot token

A third party that knows only the bot id can check the data with Telegram's public key (Ed25519, needs `ext-sodium`):

```php
use EugeneErg\TelegramBotApiClient\Application\WebApp\InitDataValidator;

$data = InitDataValidator::forThirdParty($botId)->validate($initData, maxAge: Duration::minutes(60));
// testEnvironment: true for Mini Apps in the Telegram test environment
```

## What you get

`InitData` holds what Telegram sent:

- `user` and `receiver` (`WebAppUser`: id, names, username, language, premium, photo);
- `chat` (`WebAppChat`), `chatType` (`WebAppChatType`) and `chatInstance`;
- `queryId`, to answer with `Bot::answerWebAppQuery()`, and `canSendAfter`;
- `joinRequestQueryId`, when the Mini App was opened for a join request: decide it with `Bot::decideJoinRequest()`;
- `startParam` and `authenticatedAt`;
- `fields`, every received field as is, including those this version does not know yet.

A kind of chat Telegram adds later does not make genuine data invalid: `chatType` is then `null`, and the value stays in `fields`.

## Login Widget

The Telegram Login Widget now uses OpenID Connect: it returns a signed JWT (`id_token`) that you check against the keys published at `https://oauth.telegram.org/.well-known/jwks.json`. That is a standard JWT check, so use a JWT library for it; see [Telegram's documentation](https://core.telegram.org/widgets/login).
