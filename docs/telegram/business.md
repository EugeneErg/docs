# Business accounts

A bot connected to a business account receives `BusinessMessageReceived`, `BusinessMessageEdited`, `BusinessMessagesDeleted` and `BusinessConnectionChanged`. `$bot->reply($e->message, ...)` answers on behalf of the account by itself. The account is managed through `$bot->business($connection)`: it takes the connection, its id or a message received through it.

```php
$listeners->listen(BusinessMessageReceived::class, function ($e) use ($bot) {
    $bot->business($e->message)->markAsRead($e->message);
    $bot->reply($e->message, new TextMessage('We will answer soon'));
});

$bot->business($connectionId)->setBio('Open 9 to 21');
$balance = $bot->business($connectionId)->starBalance();
$bot->business($connectionId)->postStory(
    new NewStory(new StoryPhoto(LocalFile::fromPath('sale.jpg')), 'Sale', [new StoryArea(new AreaPosition(50, 80, 40, 10), new LinkArea('https://example.com'))]),
    StoryPeriod::OneDay,
);
```

The rights granted to the bot are `BusinessConnection::$rights`; `$connection->allows(BusinessRight::Reply)` also accounts for a connection that is switched off.

## Gifts of a business account

The gifts of a business account are `$bot->business($connection)->gifts()`, `convertGiftToStars()`, `upgradeGift()`, `transferGift()` and `deleteGift()`. A received gift is the `GiftReceived` or `UniqueGiftReceived` service event.
