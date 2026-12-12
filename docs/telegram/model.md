# Model and architecture

## The model

| Concept | Types |
|---|---|
| Bot | `BotCommand`, `CommandScope`, `MenuButton` (`CommandsMenuButton`, `WebAppMenuButton`, `DefaultMenuButton`), `BotSettingsChange` |
| Chats | `Chat` → `PrivateChat`, `Group`, `Supergroup`, `Channel`; an address is a `ChatReference` = `ChatId` \| `ChatUsername` |
| Message | `Message` (the envelope) + `MessageContent`: `Text`, `Photo`, `Video`, `Animation`, `Audio`, `Document`, `Voice`, `VideoNote`, `Sticker`, `Location`, `Venue`, `Contact`, `Dice`, `RichContent`, `ServiceEvent`…, `UnsupportedContent` |
| Sender, forward, reply | `UserSender` \| `ChatSender`; `Forward` with `UserOrigin`, `HiddenUserOrigin`, `ChatOrigin`, `ChannelOrigin`; `Reply` with `Quote`, `ExternalReply`, a story, a checklist task or a poll option |
| Text | `FormattedText` (incoming, correct UTF-16 offsets), `MessageText` (outgoing: HTML, MarkdownV2 or entities), 22 kinds of `MessageEntity` |
| Files | a source is a `FileSource` = `FileId` \| `RemoteFile` \| `LocalFile`; received files (`PhotoSizes`, `VideoFile`, `AudioFile`…) are `TelegramFile`s that `download()` takes |
| Keyboards | `InlineKeyboard` of `UrlButton`, `CallbackButton`, `WebAppButton`, `LoginButton`, `SwitchInlineQueryButton`, `CopyTextButton`, `GameButton`, `PayButton`…; `ReplyKeyboard`, `RemoveKeyboard`, `ForceReply` |
| Updates | `Update` = `UpdateId` + `UpdateEvent`: `MessageReceived`, `MessageEdited`, `ChannelPostPublished`, `ChannelPostEdited`, `CallbackQueryReceived`, `PollUpdated`, `PollAnswered`, `ShippingQueryReceived`, `PreCheckoutQueryReceived`, `InlineQueryReceived`, `InlineResultChosen`, `BotMembershipChanged`, `MembershipChanged`, `JoinRequestReceived`, `ReactionChanged`, `ReactionCountsChanged`, `BusinessConnectionChanged`, `BusinessMessageReceived`, `BusinessMessageEdited`, `BusinessMessagesDeleted`, `ChatBoosted`, `ChatBoostRemoved`, `PaidMediaPurchased`, `GuestMessageReceived`, `ManagedBotChanged`, `SubscriptionChanged`…, `UnsupportedUpdate` |
| Polls | `Poll`, `PollOption` (with a stable `PollOptionId`), `PollAnswer`; sending: `PollMessage`, `PollChoice` |
| Chat management | `ChatInfo` (with `ChatAppearance`, `Birthdate`, `UserRating`, `BusinessProfile`, `ShareTheme`), `ChatPhoto`; members: `ChatMember` and its subclasses, `ChatPermissions`, `AdministratorRights`, `MembershipChange`; invitations: `InviteLink`, `NewInviteLink`, `JoinRequest` |
| Inline mode | `InlineQuery`, `ChosenInlineResult`, `InlineAnswer`, `InlineResultsButton`, results in `Domain\Inline\Result` |
| Payments | `StarsInvoice`, `ProviderInvoice`, `LabeledPrice`, `ShippingOption`; received: `InvoiceContent`, `SuccessfulPayment`, `RefundedPayment`, `ShippingQuery`, `PreCheckoutQuery` |
| Service events | `MembersJoined`, `MemberLeft`, `TitleChanged`, `MessagePinned`, `TopicCreated`, `TopicEdited`, `AutoDeleteTimerChanged`, `VideoChatStarted`, `WebAppDataReceived`, `UsersShared`, `ChatShared`, `WriteAccessAllowed`, `ChatBackgroundSet`, `TonWalletTransferred`, `PassportDataReceived`… all implement `ServiceEvent` |
| Values | `Duration`, `Url`, `GeoPoint`, identifiers as value objects (`MessageId`, `UserId`, `FileId`, …); amounts as `Money` |

## Bot API coverage

All 194 methods and every field of Bot API 10.5 are available through the domain model. The registry `Infrastructure\Mapping\Coverage` lists every field of every type and method with its status, and a test compares it with the specification: a field Telegram adds fails the build until it gets a status. A daily workflow downloads the specification and opens a pull request with what is new.

The wire level, generated one to one from the specification, stays available for whatever you need before the model catches up:

```php
$telegram->raw()->deleteEphemeralMessage(chatId: 42, receiverUserId: 7, ephemeralMessageId: 1);
```

## Architecture

```
src/
├── Domain/           the domain model; depends on nothing else
├── Application/      Bot (the facade), LongPolling, WebhookRequestParser, UpdateDispatcher, ports
├── Infrastructure/
│   ├── Raw/          Bot API types and methods, 1:1 with the specification   [generated]
│   ├── Mapping/      the anti-corruption layer: Inbound, Outbound, the coverage registry
│   ├── Gateway/      adapters of the Application ports (one per port)
│   ├── Api/          the Bot API HTTP client, retries, file downloads
│   ├── Http/         a PSR-18 client on cURL, multipart
│   ├── Serialization/ the hydrator and normalizer driven by the generated schema
│   └── Event/        a minimal PSR-14 implementation
└── Telegram.php      the composition root
```

The dependency rule (Domain ← Application ← Infrastructure) is checked by a test. The decisions and the rejected alternatives are in [`docs/decisions.md`](https://github.com/EugeneErg/TelegramBotApiClient/blob/master/docs/decisions.md).

## Public API and compatibility

The project follows [semantic versioning](https://semver.org/). A minor or patch release never breaks code that uses the public API:

- **Public:** `Telegram`, everything in `Domain` and `Application` that is not marked `@internal`, the exceptions in `Exception`, `Infrastructure\Event` (PSR-14), `Infrastructure\Http\CurlHttpClient`, `Infrastructure\Api\WebhookReplyEncoder`, `Infrastructure\SystemSleeper` and the [testing kit](./testing).
- **Internal** (`@internal`; PHPStan and IDEs warn when you use it): the ports in `Application\Port`, the constructors of `Bot`, `ChatActions` and the other application classes, and Gateway, Mapping and Serialization. Get these objects from `Telegram`; to replace the transport, pass your own PSR-18 client to `Telegram::create()`; in tests use `FakeTelegram`.
- **`Infrastructure\Raw`**, reached through `$telegram->raw()`, mirrors the Bot API one to one and changes when Telegram changes it, in minor releases.
- **New Bot API versions** arrive in minor releases: new methods, new optional parameters at the end, new classes. Variants from a newer API than the library knows arrive as `Unknown*`, `UnsupportedContent` or `UnsupportedUpdate`, so an update from Telegram never breaks a running bot.

Public methods of public classes never take or return internal types; an architecture test checks it. Every pull request is compared with the branch it goes into by [Roave BackwardCompatibilityCheck](https://github.com/Roave/BackwardCompatibilityCheck): a break fails the build unless it is deliberate and labelled, and then the next release is a major one. Each such break comes with an upgrade section in the [changelog](https://github.com/EugeneErg/TelegramBotApiClient/blob/master/CHANGELOG.md).
