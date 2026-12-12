# Bot settings

```php
use EugeneErg\TelegramBotApiClient\Domain\Bot\{BotCommand, CommandScope, WebAppMenuButton, BotSettingsChange};

$settings = $bot->settings();
$settings->setCommands([new BotCommand('start', 'Start'), new BotCommand('help', 'Help')], language: 'en');
$settings->setCommands([new BotCommand('ban', 'Ban a user')], CommandScope::chatAdministrators($groupId));
$settings->setDescription('I help with orders', 'en');
$settings->setMenuButton(new WebAppMenuButton('Shop', 'https://example.com/shop'));
$settings->change(new BotSettingsChange(supportsInlineQueries: true, canReadAllGroupMessages: false));
```

- The scope of commands is `CommandScope::default()`, `allPrivateChats()`, `allGroupChats()`, `allChatAdministrators()`, `chat()`, `chatAdministrators()` or `chatMember()`; Telegram shows the list of the narrowest scope that matches.
- Texts are localized by a two-letter language code; `null` instead of a text removes the variant for that language.
- `BotSettingsChange` covers what is set in @BotFather; `null` leaves a setting as it is.

## Managed bots

When managing other bots is enabled in @BotFather, a bot can ask a user to create a bot and then manage it:

```php
use EugeneErg\TelegramBotApiClient\Domain\Keyboard\Reply\{ReplyKeyboard, RequestManagedBotButton};
use EugeneErg\TelegramBotApiClient\Domain\Message\Content\Service\ManagedBotCreated;

$bot->send(TextMessage::plain('Create an assistant'), $user,
    new ReplyKeyboard([[new RequestManagedBotButton('Create a bot', requestId: 1, suggestedUsername: 'shop_helper_bot')]]));

// ManagedBotCreated (a message) or ManagedBotChanged (an update: created, new token or new owner) arrived
$managed = $bot->managedBot($created->bot);
$helper = Telegram::create($managed->token());    // the token is a BotToken, ready for a client
$managed->restrictAccess([$user, 123456]);        // the owner plus up to 10 users; openAccess() for everyone
$managed->replaceToken();                         // revoke the current token
```

The buttons that request users, a chat or a managed bot can be saved for a Mini App: `$bot->user($user)->prepareKeyboardButton($button)` returns a `PreparedKeyboardButtonId`.
