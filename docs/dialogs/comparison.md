---
aside: false
pageClass: comparison-page
---

# Comparison

In PHP dialogs are a part of bot frameworks: BotMan, Nutgram and php-telegram-bot each have "conversations". This library is only that part, without the bot. The facts were checked **on 23 December 2026** in the source of BotMan 2.8.11, Nutgram 5.0.7 and longman/telegram-bot 0.86.0.

## Features

| | **This library** | [BotMan](https://github.com/botman/botman) | [Nutgram](https://github.com/nutgram/nutgram) | [php-telegram-bot](https://github.com/php-telegram-bot/core) |
|---|---|---|---|---|
| What it is | an engine of dialogs | a bot framework | a bot framework | a bot framework |
| Messengers | any, by a channel you write | many, by drivers | Telegram | Telegram |
| A step is | a class with data | a closure | a method | a value you keep in notes |
| What is stored | the name of a step and JSON | the serialized conversation and closures | the serialized conversation | JSON notes |
| Where | your storage, in a transaction | a cache, for a limited time | a PSR-16 cache, 12 hours by default | MySQL |
| Dialogs of a person in a chat | several, one or in parallel | one | one, and one more in each thread | one |
| A reply to an earlier question | goes to its dialog, marked as not current | goes to the current step | goes to the current step | goes to the current command |
| A webhook that comes twice | handled once, by the contract of the storage | not checked | not checked | checked by the id of the update |
| Messages of one chat at the same time | one after another, by a lock | no lock | no lock | no lock |
| Sending | saved with the dialog, sent after, again if it failed | at once | at once | at once |
| Commands, middleware, a client of the API | no | yes | yes | yes |
| PHP | 8.3 | 7.1 | 8.4 | 8.1 |

What this library adds is what happens when something goes wrong: two messages at once, a repeated webhook, a network that fails. What it lacks is everything around a dialog: it is not a bot, and you write the channel and the storage, or copy them from [the example](https://github.com/EugeneErg/dialogs/tree/main/examples/telegram-sign-in).

## When to pick something else

- **You want a Telegram bot this evening:** [Nutgram](https://nutgram.dev/) has the API, handlers, menus and conversations in one package.
- **You need Slack, Messenger or a widget on a site now:** [BotMan](https://botman.io/) has drivers for them.
- **Your bot runs on php-telegram-bot with MySQL** and its dialogs are short: its conversations are enough.
- **You only send and receive messages:** a client, such as [ours](/telegram/).
