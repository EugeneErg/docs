# Messages

```php
use EugeneErg\TelegramBotApiClient\Telegram;
use EugeneErg\TelegramBotApiClient\Domain\Chat\{ChatId, ChatUsername};
use EugeneErg\TelegramBotApiClient\Domain\Message\Outgoing\{TextMessage, Album, PhotoMessage, VideoMessage, SendOptions, ReplyTo};
use EugeneErg\TelegramBotApiClient\Domain\Text\MessageText;

$bot = Telegram::create('123456:ABC-DEF...')->bot();

$bot->send(new TextMessage('Plain text, <b> is not markup'), 42);
$bot->send(TextMessage::html('<b>Hello</b>, ' . MessageText::escapeHtml($name)), 42);
$bot->send(new TextMessage('To the channel'), new ChatUsername('@my_channel'), options: (new SendOptions())->silently());

$bot->sendAlbum(new Album(
    new PhotoMessage(LocalFile::fromPath('/tmp/1.jpg'), MessageText::plain('Caption')),
    new VideoMessage(new FileId('BAACAgIAAxkBAAI...')),
), 42);
```

A reply to a received message keeps its forum topic and business connection by itself:

```php
$bot->reply($message, TextMessage::plain('Got it'));
```

Edit, delete and forward by the message itself or by its address, `ChatMessage`; `editText()` also takes a `RichMessage`. Inline messages are addressed by `InlineMessageId`; Telegram does not return the message then, and the return type says so:

```php
$edited = $bot->editText($message, MessageText::plain('New text'));   // Message
$bot->editText(new InlineMessageId($id), MessageText::plain('...'));  // null
$bot->deleteMany($chatId, ...$ids);  // any number, in batches of 100
```

Any file of a message can be downloaded — a document, a photo of the size you need, a voice note, a sticker — without digging down to its `FileId`:

```php
if ($message->content instanceof Document) {
    $bytes = $bot->download($message->content->document);       // up to 20 MB
}
$bot->downloadTo($message->content->sizes->largest(), '/tmp/photo.jpg');
```

## Streaming drafts

While an answer is being generated (by an LLM, say), a private chat can show it as an animated draft. A draft is a 30-second preview, so `finish()` sends the real message and closes the stream:

```php
$stream = $bot->draft($user, canStop: true);   // a private chat: PrivateChat, User, ChatId or int
$stream->thinking();                             // "Thinking…"
foreach ($llm->stream($prompt) as $chunk) {
    $text .= $chunk;
    $stream->show($text);                        // the whole text, not the increment
}
$stream->finish(MessageText::markdownV2($text));
```

With `canStop: true` the user gets a stop button. Pressing it arrives as a `MessageGenerationStopped` event, and `$stream->isStoppedBy($event->stop)` tells which stream it belongs to. `keepOnStop` without `canStop` makes no sense and is rejected with an exception.

The stop event is an ordinary update: with single-threaded long polling it is handled only after the current handler has finished generating. To really interrupt generation, handle updates apart from generation (webhooks, a queue, workers) and pass a cancellation signal to the generator by `draftId`.

## Rich messages

Headings, lists, tables and embedded media are described with Telegram's rich markup (HTML or Markdown; these are dialects of their own, not the `parse_mode` of ordinary messages). They are sent like any other content:

```php
use EugeneErg\TelegramBotApiClient\Domain\Message\Rich\{RichMessage, RichMedia};

$bot->send(RichMessage::html(
    '<h1>Report</h1><p>Sales went up</p><img src="tg://photo?id=chart">',
    [new RichMedia('chart', new PhotoMessage(LocalFile::fromPath('/tmp/chart.png')))],
), $chat);

$bot->send(RichMessage::markdown("# Summary\n\n- one\n- two", rightToLeft: false, detectEntities: true), $chat);
```

Media are referenced as `tg://photo?id=…`, `tg://video?id=…`, `tg://document?id=…` and `tg://audio?id=…`. A caption on the media itself is forbidden (Telegram would silently drop it): write the text in the markup. In a draft (`$stream->show(RichMessage …)`) only files already on Telegram servers (`FileId`) are allowed.

A received rich message arrives as `RichContent`: a tree of blocks (`Paragraph`, `Heading`, `ListBlock`, `Table`, `Quotation`, `Gallery`, `Details`, `MapBlock`, `ButtonRow`, `MediaBlock`…) with formatted text (`Styled`, `Linked`, `UserMention`, `FormattedDate`…). Any text has `plainText()`:

```php
if ($message->content instanceof RichContent) {
    foreach ($message->content->blocks as $block) {
        if ($block instanceof Heading) {
            echo str_repeat('#', $block->level), ' ', $block->text->plainText(), "\n";
        }
    }
}
```

Unknown new kinds of blocks and text arrive as `UnsupportedBlock` and `UnsupportedRichText` with their raw data, without breaking the whole message.

### From blocks

The same classes build a message without markup or escaping:

```php
use EugeneErg\TelegramBotApiClient\Domain\Message\Rich\Block\{Heading, Paragraph, ListBlock, ListItem, MediaEmbed, Caption, ButtonRow};
use EugeneErg\TelegramBotApiClient\Domain\Message\Rich\Text\{PlainText, Fragments, Styled, TextStyle};
use EugeneErg\TelegramBotApiClient\Domain\Message\Rich\RichButton;

$bot->send(RichMessage::blocks([
    new Heading(new PlainText('Report'), 2),
    new Paragraph(new Fragments(new PlainText('Growth '), new Styled(TextStyle::Bold, new PlainText($growth)))),
    new ListBlock([new ListItem([new Paragraph(new PlainText('done'))], checked: true)]),
    new MediaEmbed(new PhotoMessage(LocalFile::fromPath('/tmp/chart.png')), new Caption(new PlainText('Chart'))),
    new ButtonRow([new RichButton(new PlainText('Details'), new CallbackButton('Details', 'details'))]),
]), $chat);
```

A received `RichContent` can be sent back: `RichMessage::blocks($content->blocks)` sends its media by their `FileId`. What Telegram would reject or silently ignore is rejected before the request: unknown blocks, a caption on the media itself, a list item label from a received message, an icon, style or `disabled` on a button's action (the look is set by `RichButton`), game and pay buttons, and a `Thinking` block outside a draft. `Thinking` is the "Thinking…" placeholder for `$stream->show(RichMessage::blocks([...]))`.

## Ephemeral messages

A message that only one user sees. It works in groups where the bot is an administrator (in a private chat Telegram answers `BOT_NOT_ADMIN`); delivery is not guaranteed, especially to users who are offline.

```php
use EugeneErg\TelegramBotApiClient\Domain\Message\Ephemeral\{Ephemeral, EphemeralMessage};

$sent = $bot->send(TextMessage::plain('Just for you'), $groupId, options: (new SendOptions())->ephemeral(Ephemeral::for($user)));

// an answer to a button press that only the presser sees (the query still needs answerCallbackQuery)
$bot->send(TextMessage::plain('Got it'), $groupId, options: (new SendOptions())->ephemeral(Ephemeral::answering($query, replaceMessage: true)));

$target = EphemeralMessage::of($sent, $user);   // Telegram does not return the receiver: name it
$bot->editText($target, 'Updated');             // editCaption, editMedia, editKeyboard work the same way
$bot->delete($target);
```

Text, media (except albums), stickers, locations, venues, contacts and rich messages can be ephemeral; for a poll, dice, invoice, game, checklist, album, forward or copy the option is rejected with an exception. `$bot->reply()` to a received ephemeral message makes the answer ephemeral for its author by itself, because Telegram would not accept it otherwise.

## Widgets

An HTML widget inside a message: your own code, data and queries to the bot. For now Telegram allows widgets to some bots only (others get `INPUT_MEDIA_WIDGET_NOT_ALLOWED`), in production only in private chats, and such messages are always protected from forwarding.

```php
use EugeneErg\TelegramBotApiClient\Domain\Widget\{WidgetMessage, SharedWidgetMessage};

$sent = $bot->send(new WidgetMessage($html, height: 200, publicData: '{"votes":0}', allowQueries: true, shared: true), $user);
$widgetId = $sent->content->widget->id;                // WidgetContent; a shared widget has an id

$bot->send(new SharedWidgetMessage($widgetId, chatData: '{"seat":5}'), $otherUser);
$bot->editSharedWidgetData($widgetId, '{"votes":1}');  // for all its messages at once, at most once a second
$bot->editWidgetData($sent, chatData: '{"seat":6}');   // null keeps it, '' removes it

// queries from a widget: WidgetQueryReceived / SharedWidgetQueryReceived, answer within 15 seconds
$bot->answerWidgetQuery($event->query, '{"ok":true}');
```

Telegram's limits are checked at construction: HTML up to 32768 bytes and up to 4096 bytes after zlib compression, data up to 1024 bytes. A query carries a `DataQuery` (with a TON wallet card if the user attached one), a `SignedDataQuery` (data signed by a wallet: check the signature) or a `SentTransactionQuery`. Widgets and rich messages can also be inline results (without uploading new files).

## Live photos

A short video (up to 10 seconds and 10 MB) together with a still frame:

```php
use EugeneErg\TelegramBotApiClient\Domain\Message\Outgoing\{LivePhotoMessage, PaidLivePhoto};

$bot->send(new LivePhotoMessage(LocalFile::fromPath('/tmp/live.mp4'), LocalFile::fromPath('/tmp/still.jpg'), 'Caption'), $chat);
```

`LivePhotoMessage` fits wherever photos and videos do: in albums, in `editMedia()`, in the media of a poll and of its options; in paid media use `PaidLivePhoto`. A received one arrives as `LivePhoto` (`$content->livePhoto`: the video, its size, duration and the `photo` frame).

## Reactions, media edits, live location, batches

```php
$bot->react($message, '👍');                        // a string is an emoji; a bot has one reaction per message
$bot->removeReaction($message);
$bot->editMedia($message, new PhotoMessage(new FileId($id), 'New caption'));
$bot->updateLiveLocation($sent, new GeoPoint(55.75, 37.62));
$bot->stopLiveLocation($sent);
$bot->forwardMany($fromChat, [10, 11, 12], $toChat);  // up to 100, in any order, albums are kept
$bot->copyMany($fromChat, [10, 11], $toChat, removeCaptions: true);
```

The `ReactionChanged` (`$e->change->added()`, `removed()`) and `ReactionCountsChanged` events need administrator rights and `message_reaction` / `message_reaction_count` in allowed updates.

## Text and commands

`$message->text()` returns the text of a message or the caption of its media (`FormattedText`, castable to string). `$message->isCommand('start')` checks for a command, and `$message->command()` returns it: for `/start@my_bot ref-42` that is `name: 'start'`, `arguments: 'ref-42'`, `addressee: @my_bot`. Entity offsets are counted in UTF-16, as Telegram does, so `$text->substring($entity)` is correct for emoji.

## Polls

```php
use EugeneErg\TelegramBotApiClient\Domain\Message\Outgoing\{PollMessage, PollChoice, LinkAttachment};
use EugeneErg\TelegramBotApiClient\Domain\Shared\Duration;

$bot->send(
    PollMessage::regular('Lunch?', 'Pizza', new PollChoice('Sushi', new LinkAttachment('https://example.com/menu')))
        ->notAnonymous()
        ->allowAddingOptions()
        ->closeAfter(Duration::minutes(30)),
    to: 42,
);

$bot->send(PollMessage::quiz('2 + 2 = ?', ['3', '4', '5'], 1)->withExplanation('Arithmetic'), 42);

$results = $bot->stopPoll($pollMessage);   // the Poll with its results
```

The Bot API rules are checked at construction: 1–12 options; a quiz has correct answers and only a quiz has an explanation; options can be added only to a non-anonymous regular poll; a poll closes either after a period or at a date. The media of the description and of the options are different sets of types (`PollMedia`, `PollChoiceMedia`), so a sticker cannot go into a poll's description. Incoming votes are `PollAnswered` events (`PollAnswer` with the voter as `User|Chat`), changes of a poll are `PollUpdated`.

## Games

```php
$bot->send(new GameMessage('snake'), $chatId);           // a game from @BotFather; the Play button is added by itself
$bot->setGameScore($gameMessage, $user, 120);            // the high score table in the message is updated
$top = $bot->gameHighScores($gameMessage, $user);
```

Pressing a game button is a `CallbackQuery` with a `GameRequest` in its `payload`; answer with `answerCallbackQuery($query, url: $gameUrl)`.

## Checklists

Checklists (on behalf of a business account only) are `new ChecklistMessage('Groceries', [new ChecklistItem(1, 'Bread')])` with `SendOptions::forBusinessConnection()`; edit them with `$bot->editChecklist($message, ...)`. Ticked and added tasks arrive as the `ChecklistTasksDone` and `ChecklistTasksAdded` service events.

## Paid media

Paid media are `new PaidMediaMessage(50, [new PaidPhoto($file), new PaidVideo($video)], 'Caption', payload: 'post-1')`; received ones are `PaidMedia` content (`PaidMediaPreview` before purchase), and a purchase is the `PaidMediaPurchased` event.
