# Inline mode

```php
use EugeneErg\TelegramBotApiClient\Domain\Inline\{InlineAnswer, InlineResultsButton};
use EugeneErg\TelegramBotApiClient\Domain\Inline\Result\{Article, Photo};
use EugeneErg\TelegramBotApiClient\Domain\Update\InlineQueryReceived;

$listeners->listen(InlineQueryReceived::class, function (InlineQueryReceived $e) use ($bot, $catalog) {
    $page = $catalog->search($e->query->query, offset: (int) $e->query->offset);

    $answer = InlineAnswer::of(...array_map(fn($item) => $item->photoFileId !== null
        ? Photo::cached($item->id, $item->photoFileId, caption: $item->name)
        : new Article($item->id, $item->name, TextMessage::html($item->html), description: $item->summary),
        $page->items,
    ))->personal();

    $bot->answerInlineQuery($e->query, $page->hasMore ? $answer->nextPage((string) $page->next) : $answer);
});
```

- Every kind of result is a class: `Article`, `Photo`, `Gif`, `Mpeg4Gif`, `Video`, `Audio`, `Voice`, `Document`, `Sticker`, `Location`, `Venue`, `Contact`, `Game`.
- The factory tells where the file comes from: `Photo::fromUrl(...)` makes Telegram download it, `Photo::cached($fileId)` uses a file already on Telegram servers. Each factory has only its own parameters: a download by URL needs a thumbnail, `Document::fromUrl()` needs a format (Telegram accepts only PDF and ZIP by URL), and `Video::embedded()` (a page with a player) needs the content to send instead of the video.
- What is sent when a result is chosen uses the same types as `send()`: `TextMessage`, `LocationMessage`, `VenueMessage`, `ContactMessage` or `InvoiceMessage`. Anything else (`PhotoMessage` and the like) cannot be passed here: the parameter type forbids it.
- `InlineAnswer` checks Telegram's limits: at most 50 results, unique ids, an offset of 1–64 bytes.
- A chosen result is the `InlineResultChosen` event (enable inline feedback in @BotFather).
- Mini Apps: check their launch data first (see [Mini Apps](/telegram/mini-apps)), then `$bot->answerWebAppQuery($queryId, $result)` and `$bot->savePreparedInlineMessage($user, $result, allowUsers: true)`.

## Guest messages

A bot can be called "as a guest" into a chat it is not a member of. Such a message arrives as its own event, `GuestMessageReceived` (not a `MessageEvent`, so that general handlers do not try to answer with an ordinary message), and the answer is an inline result:

```php
$listeners->listen(GuestMessageReceived::class, function (GuestMessageReceived $event) use ($bot): void {
    $bot->answerGuestQuery($event->message, new Article('w', 'Weather', new TextMessage('+5 and sunny')));
});
```

`$message->guestCaller` is who called the bot (a user or a chat). `Bot::reply()` to a guest message throws an exception with a hint: an ordinary answer would never get there.
