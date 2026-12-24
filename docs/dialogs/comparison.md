---
aside: false
pageClass: comparison-page
---

# Comparison

In PHP dialogs are a part of bot frameworks: BotMan, Nutgram, php-telegram-bot and Chat SDK for PHP each have "conversations". This library is only that part, without the bot. The facts were read **on 24 December 2026** in the source of BotMan 2.8.11, Nutgram 5.0.7, longman/telegram-bot 0.86.0 and bootdesk/chat-sdk-core 0.4.47; we have not run them against real messengers. Ours are of dialogs 0.3 and dialogs-telegram 0.1; the latter has been tried on a fake Telegram, not yet on the real one.

## Features

| | **This library** | [BotMan](https://github.com/botman/botman) | [Nutgram](https://github.com/nutgram/nutgram) | [php-telegram-bot](https://github.com/php-telegram-bot/core) | [Chat SDK for PHP](https://github.com/bootdesk/chat-sdk-core) |
|---|---|---|---|---|---|
| What it is | an engine of dialogs | a bot framework | a bot framework | a bot framework | a kit for chats in many messengers |
| Messengers | Telegram by [a package](/dialogs/telegram), any other by a channel you write | many, by drivers | Telegram | Telegram | Telegram, WhatsApp, Slack and others, by adapters |
| A step is | a class with data | a closure | a method | a value you keep in notes | a method, named by a string |
| Where one may go from a step | read from types, checked at the start | in the code | in the code | in the code | in the code |
| What is stored | the name of a step and JSON | the serialized conversation and closures | the serialized conversation | JSON notes | the name of a class and a method, an array |
| Where | your storage, in a transaction | a cache, for a limited time | a PSR-16 cache, 12 hours by default | MySQL | a state adapter |
| Dialogs of a person in a chat | several, one or beside each other | one | one, and one more in each thread | one | one, with a stack of those that wait |
| A reply to an earlier question | goes to its dialog, and the scenario is told | goes to the current step | goes to the current step | goes to the current command | goes to the current step |
| A webhook that comes twice | handled once, by the contract of the storage | not checked | not checked | checked by the id of the update | checked by the id of the message, for 5 minutes |
| Messages of one chat at the same time | one after another, by a lock | no lock | no lock | no lock | a lock; by default the second is dropped, a queue may be chosen |
| Sending | saved with the dialog, sent after, again if it failed | at once | at once | at once | at once |
| The person is silent | a method of the scenario | — | — | — | — |
| A test of a talk | in memory, and a walk through all the answers | a tester in [another package](https://github.com/botman/studio-addons) | a fake bot | — | — |
| Commands, middleware, a client of the API | no | yes | yes | yes | yes |
| PHP | 8.3 | 7.1 | 8.4 | 8.1 | 8.2 |

What this library adds is what happens when something goes wrong: two messages at once, a repeated webhook, a network that fails, a person who has gone. What it lacks is everything around a dialog: it is not a bot, and you write the storage, or copy it from [the example](https://github.com/EugeneErg/dialogs/tree/main/examples/telegram-sign-in).

## When to pick something else

- **You want a Telegram bot this evening:** [Nutgram](https://nutgram.dev/) has the API, handlers, menus and conversations in one package.
- **You need many messengers now, with cards and files:** [Chat SDK for PHP](https://github.com/bootdesk/chat-sdk-core) is young and has the most adapters; [BotMan](https://botman.io/) has drivers and a long history.
- **Your bot runs on php-telegram-bot with MySQL** and its dialogs are short: its conversations are enough.
- **You only send and receive messages:** a client, such as [ours](/telegram/).
