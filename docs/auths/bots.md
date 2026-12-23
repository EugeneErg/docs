# A message to a bot

The site shows a code, the person sends it to your bot, and the browser that showed it is signed in.

```php
$telegram = new InboundCode(new ProviderType('telegram'), $requests, $clock);

// 1. the site: keep the token in a cookie, show the link
$started = $telegram->start(new Action('sign-in'), origin: 'Chrome, 203.0.113.5');
$link = 'https://t.me/your_bot?start=' . $started->code;

// 2. the bot: what is asked for, null when the code is wrong or has expired
$pending = $telegram->find($codeFromTheMessage);
// ask "Sign in to example.com? From: Chrome, 203.0.113.5", and after "Yes"
$telegram->approve($codeFromTheMessage, new ChannelAddress((string) $senderId));

// 3. the site, every few seconds: null while there is no answer
$proof = $telegram->finish($_COOKIE['sign_in'] ?? '', new Action('sign-in'));
```

A code is twelve consonants; small letters, spaces and dashes are understood when a person types it by hand.

## Always ask

Somebody can start a sign-in on their own computer and send your user the link: "press Start to get the prize". A bot that approves at once lets them in as your user. So `find()` and `approve()` are two steps, and between them the bot must show what is asked for and from where, with a button "No".

## Do not trust the browser's words

`origin` is shown to the person who decides, and the one who may be cheating writes the `User-Agent` header. Shown as it is, it can say "You have won! Press Yes". Take the name of the browser from a list of your own and check that the address is an address, as [Origin](https://github.com/EugeneErg/dialogs/blob/main/examples/telegram-sign-in/src/Origin.php) in the example does.

## Which channels

Only those that tell for certain who the sender is, as messengers do, and only when you have checked that the webhook comes from them. For Telegram that is the header `X-Telegram-Bot-Api-Secret-Token`. The number of an SMS and the *From* of an email are easy to forge: use [a code](./codes) there.

Take private chats only: in a group anybody could press the button.

## A bot that works

[telegram-sign-in](https://github.com/EugeneErg/dialogs/tree/main/examples/telegram-sign-in) is a site and a bot you can run at home. The talk is led by [Dialogs](/dialogs/), and the two libraries know nothing of each other.
