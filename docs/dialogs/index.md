---
layout: home

hero:
  name: Dialogs
  text: Scripted dialogs in messengers, for PHP
  tagline: An order, a survey, a confirmation. You write the script; the library remembers where everybody has stopped and loses no message.
  actions:
    - theme: brand
      text: Get started
      link: /dialogs/getting-started
    - theme: alt
      text: Why this library?
      link: /dialogs/why
    - theme: alt
      text: Comparison
      link: /dialogs/comparison

features:
  - title: A script is a class
    details: start() asks the first question, answer() looks at the answer and says where to go. Ask, Finish or SwitchTo, and nothing else.
  - title: Steps are data
    details: A step is a small typed class. How it looks, with which text and buttons, is up to the channel, its own for each messenger.
  - title: People answer out of order
    details: A reply to an earlier question, or a press of an old button, reaches its own dialog, and the script is told the question is not the last.
  - title: The same message twice
    details: Messengers repeat a webhook when you are slow. A message is handled once, and those of one chat go one after another.
  - title: Nothing is lost on the way out
    details: What the bot says is saved together with the dialog and sent after. If the network fails, it is sent later, in the same order.
  - title: No messenger, no framework, no database
    details: PHP 8.3+ and a PSR-20 clock. You give a channel and a storage; an example with Telegram and SQLite is there to copy.
---
