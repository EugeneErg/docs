# Chats and users

Everything about one chat goes through `$bot->chat($chat)`: it takes the `Chat` of a message, a `ChatId`, a `ChatUsername` or an id.

```php
use EugeneErg\TelegramBotApiClient\Domain\Chat\Member\{ChatPermissions, ChatPermission, AdministratorRights, AdminRight};
use EugeneErg\TelegramBotApiClient\Domain\Chat\Invite\NewInviteLink;

$chat = $bot->chat($message->chat);

$chat->restrict($message->from, ChatPermissions::of(ChatPermission::SendMessages), until: new DateTimeImmutable('+1 hour'));
$chat->ban($spammer);                 // forever, their messages are deleted
$chat->kick($user);                   // remove without a ban: they can come back
$chat->promote($user, AdministratorRights::of(AdminRight::DeleteMessages, AdminRight::PinMessages));
$chat->demote($user);

$link = $chat->createInviteLink(NewInviteLink::requiringApproval('Team'));

$listeners
    ->listen(JoinRequestReceived::class, fn($e) => $bot->chat($e->request->chat)->approveJoinRequest($e->request->from))
    ->listen(MembershipChanged::class, fn($e) => $e->change->joined() ? $bot->send(new TextMessage('Welcome!'), $e->change->chat->id) : null);
```

- Rights and permissions are sets: whatever is not listed is denied. `ChatPermissions` are sent in independent-permissions mode, so `SendOtherMessages` does not silently turn on `SendMessages`.
- A member's status is a class of its own: `Owner`, `Administrator`, `RegularMember`, `RestrictedMember`, `LeftMember`, `BannedMember`; `isPresent()` tells whether they are in the chat. `null` as the end of a ban or restriction means forever.
- Events: `BotMembershipChanged` (the bot was added, removed or blocked), `MembershipChanged` (a member's status; needs `chat_member` in allowed updates), `JoinRequestReceived`.
- The full information about a chat is `$bot->chat($id)->info()`: appearance, birthdate, business profile, rating, accepted gifts and the rest of `ChatFullInfo`.
- Forum topics: `createTopic('News', TopicIconColor::Blue)`, `renameTopic()`, `setTopicIcon()`, `closeTopic()`, `reopenTopic()`, `deleteTopic()`; `null` instead of a topic is the General topic. To write into a topic, use `SendOptions::inThread($topic->id)`.

## Users and boosts

```php
$photos = $bot->user($message->from)->profilePhotos(limit: 1);
$boosts = $bot->user($userId)->boostsIn($channel);          // the user's boosts in a chat
$bot->user($userId)->setEmojiStatus($emojiId, until: new DateTimeImmutable('+1 day'));
$bot->user($userId)->verify('Employee');                    // for organization bots; a chat: $bot->chat($id)->verify()
```

The `ChatBoosted` and `ChatBoostRemoved` events carry the source of the boost: `PremiumBoost`, `GiftCodeBoost`, `GiveawayBoost`.

## Channel direct messages and suggested posts

In a channel's direct messages chat every user is a topic of their own, `DirectMessagesTopic` (`$message->directMessagesTopic`). `$bot->reply()` answers into it by itself; otherwise use `SendOptions::inDirectMessagesTopic()`.

```php
use EugeneErg\TelegramBotApiClient\Domain\Message\SuggestedPost\SuggestedPost;
use EugeneErg\TelegramBotApiClient\Domain\Payment\{Stars, Ton};

// the bot suggests a post to a channel: 50 stars, published at a given time
$bot->send(TextMessage::plain('Post text'), $directMessagesChat, options: (new SendOptions())
    ->inDirectMessagesTopic($topic)
    ->suggestingPost(new SuggestedPost(Stars::amount(50), new DateTimeImmutable('+1 day'))));

// moderating a suggested post (needs the "post" / "manage direct messages" rights)
if ($message->suggestedPost?->state === SuggestedPostState::Pending) {
    $bot->approveSuggestedPost($message, new DateTimeImmutable('+2 hours'));
    // or $bot->declineSuggestedPost($message, 'Off topic');
}
```

The price is 5–100000 stars (`Stars::amount()`) or 0.01–10000 TON (`Ton::nanotons()`); other currencies and amounts out of range are rejected when the `SuggestedPost` is created. The deal unfolds as the service events `SuggestedPostApproved`, `SuggestedPostApprovalFailed`, `SuggestedPostDeclined`, `SuggestedPostPaid` (stars as `StarBalance`, TON as `Money`) and `SuggestedPostRefunded`. Polls, games, checklists, albums and batches cannot be suggested; direct messages topics do not support polls, games and checklists. Such options are rejected with an exception.

## Join requests assigned to the bot

When the bot is in charge of join requests, a `JoinRequest` has a `$query`, and it must be answered within 10 seconds, either with a decision or with a Mini App, after which the decision is made separately:

```php
use EugeneErg\TelegramBotApiClient\Domain\Chat\Invite\JoinRequestDecision;

$request = $event->request;                       // JoinRequestReceived
if ($request->query !== null) {
    $bot->showJoinRequestWebApp($request, 'https://example.com/captcha');
    // … later, depending on the check:
    $bot->decideJoinRequest($request, JoinRequestDecision::Approve);   // Decline; Queue leaves it to the admins
}
```

An ordinary request without a `$query` is handled as before, with `$bot->chat($chat)->approveJoinRequest($user)`. It cannot be passed to `decideJoinRequest()`; the exception names the right method.

## More about users

```php
$posts = $bot->user($user)->personalChatMessages(10);      // latest messages of the personal channel in their profile, 1-20
$backdrops = $bot->shareThemeBackdrops();                  // backdrops for the theme of the "share link" screen

// Telegram Passport: what the user has to fix (they cannot send the data again until they do)
use EugeneErg\TelegramBotApiClient\Domain\Passport\{DataFieldError, FrontSideError, PassportElementType};
$bot->user($user)->setPassportErrors([
    new DataFieldError(PassportElementType::Passport, 'expiry_date', $dataHash, 'The document has expired'),
    new FrontSideError(PassportElementType::DriverLicense, $fileHash, 'The photo is blurry'),
]);
```

Each kind of Passport error accepts only the sections Telegram allows for it (a reverse side, for instance, only for a driver license and an ID card); anything else is rejected at construction. Shared Passport data arrives as the `PassportDataReceived` service event, still encrypted with the bot's key.
