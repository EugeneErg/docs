---
aside: false
pageClass: comparison-page
---

# Comparison

Most dialogs in PHP live inside bot frameworks: BotMan, Nutgram, php-telegram-bot and Chat SDK for PHP have "conversations". ChatFlow is the closest to this library: an engine that knows no messenger. The facts were read **on 24 December 2026** in the source of chatflowphp/core 2.1.0 with chatflowphp/telegram 2.2.0, BotMan 2.8.11, Nutgram 5.0.7, longman/telegram-bot 0.86.0 and bootdesk/chat-sdk-core 0.4.47. ChatFlow and Nutgram were also run, see [below](#the-same-failures); the rest were only read. Ours are of dialogs 0.3 and dialogs-telegram 0.1; the latter has been tried on a fake Telegram, not yet on the real one.

## Features

| | **This library** | [ChatFlow](https://github.com/chatflowphp/core) | [BotMan](https://github.com/botman/botman) | [Nutgram](https://github.com/nutgram/nutgram) | [php-telegram-bot](https://github.com/php-telegram-bot/core) | [Chat SDK for PHP](https://github.com/bootdesk/chat-sdk-core) |
|---|---|---|---|---|---|---|
| What it is | an engine of dialogs | an engine of bots: routes, scenes, middleware | a bot framework | a bot framework | a bot framework | a kit for chats in many messengers |
| Messengers | Telegram by [a package](/dialogs/telegram), any other by a channel you write | Telegram by a package, any other by an adapter you write | many, by drivers | Telegram | Telegram | Telegram, WhatsApp, Slack and others, by adapters |
| A step is | a class with data | a scene, a class; a question in it names its method by a string | a closure | a method | a value you keep in notes | a method, named by a string |
| Where one may go from a step | read from types, checked at the start | in the code; allowed ways may be declared, and are checked when one goes | in the code | in the code | in the code | in the code |
| What is stored | the name of a step and JSON | the name of a scene and a session, JSON | the serialized conversation and closures | the serialized conversation | JSON notes | the name of a class and a method, an array |
| Where | your storage, in a transaction | Redis, MySQL, PostgreSQL, SQLite or files, all ready | a cache, for a limited time | a PSR-16 cache, 12 hours by default | MySQL | a state adapter |
| Dialogs of a person in a chat | several, one or beside each other | one, with a way back | one | one, and one more in each thread | one | one, with a stack of those that wait |
| A reply to an earlier question | goes to its dialog, and the scenario is told | goes to the current scene | goes to the current step | goes to the current step | goes to the current command | goes to the current step |
| A webhook that comes twice | handled once, by the contract of the storage | not checked | not checked | not checked | checked by the id of the update | checked by the id of the message, for 5 minutes |
| Messages of one chat at the same time | one after another, by a lock | the later is handled again on top of the earlier, up to three times | no lock | no lock | no lock | a lock; by default the second is dropped, a queue may be chosen |
| Sending | saved with the dialog, sent after, again if it failed | after the dialog is saved; what has failed is lost, except for a short wait Telegram asks for | at once | at once | at once | at once |
| The person is silent | a method of the scenario | a timer the scene sets, and a method for it | — | — | — | — |
| A test of a talk | in memory, and a walk through all the answers | in memory, step by step | a tester in [another package](https://github.com/botman/studio-addons) | a fake bot | — | — |
| Commands, middleware, a client of the API | no | yes | yes | yes | yes | yes |
| PHP | 8.3 | 8.2 | 7.1 | 8.4 | 8.1 | 8.2 |

## The same failures

One talk, "How many? City? Order 2 to Paris? [Yes]", written for three libraries as their documentation advises, and a fake Telegram that fails in the same places. The code is in [bench](https://github.com/EugeneErg/dialogs/tree/main/bench): run it yourself.

| | **This library** | ChatFlow | Nutgram |
|---|---|---|---|
| Nothing fails | ✓ | ✓ | ✓ |
| The webhook brings an answer twice | ✓ | "2" becomes the city too | "2" becomes the city too |
| The webhook brings a press twice | ✓ | ✓ | ✓ |
| A double tap on "Yes" | ✓ | ✓ | two orders |
| Two messages at once | ✓ | ✓ | one is lost |
| Telegram answers 502 to a question | ✓ | the question never comes | ✓ |
| 502 to the last word | ✓ | ordered, but the person does not know | two orders |
| The process is killed at a question | ✓ | "2" becomes the city too | ✓ |
| "Yes" under a question of an old talk | ✓ | confirms the new order | confirms the new order |

We chose the cases, and they are what this library was made for. An application may close some of these holes itself, by remembering the ids of updates for example. And after a failure ours sends again by the clock, so the person waits up to a minute, while Nutgram asks again at once.

## What it adds and what it lacks

What this library adds is what happens when something goes wrong: a webhook that comes twice, a network that fails after the dialog was saved, an answer to a question of yesterday. And the whole scheme is read from types, so a forgotten answer is found before the bot starts.

What it lacks is everything around a dialog. It is not a bot. You write the storage, or copy it from [the example](https://github.com/EugeneErg/dialogs/tree/main/examples/telegram-sign-in). Slow work needs a queue of yours, while ChatFlow keeps it with the dialog and tries it up to five times. An album comes to a scenario photo by photo, and ChatFlow gathers it into one event.

There are smaller ones too. [telegram-bot-dialogs](https://github.com/koot-labs/telegram-bot-dialogs) adds dialogs to the Telegram Bot SDK: a list of methods one after another, and the serialized dialog in a cache for five minutes by default. [stepchat](https://github.com/faridmasoum/stepchat) leads a person through a form in a chat on a site, not in a messenger.

## When to pick something else

- **You want a Telegram bot this evening:** [Nutgram](https://nutgram.dev/) has the API, handlers, menus and conversations in one package.
- **You want an engine with everything ready,** storages, commands, middleware and Telegram: [ChatFlow](https://github.com/chatflowphp/core). Give your orders and payments a key, a handler may run twice.
- **You need many messengers now, with cards and files:** [Chat SDK for PHP](https://github.com/bootdesk/chat-sdk-core) is young and has the most adapters; [BotMan](https://botman.io/) has drivers and a long history.
- **Your bot runs on php-telegram-bot with MySQL** and its dialogs are short: its conversations are enough.
- **You only send and receive messages:** a client, such as [ours](/telegram/).
