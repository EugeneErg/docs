---
layout: home

hero:
  name: Dialogs
  text: Scripted dialogs in messengers, for PHP
  tagline: An order, a booking, a survey, a confirmation. A scenario is a class whose methods are answers; the library remembers where everybody has stopped and loses no message.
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
  - title: The types are the scheme
    details: A method takes a step and an answer and returns what comes next. A forgotten answer or a step without a way out is found when the application starts.
  - title: Nothing is lost, nothing counts twice
    details: The answer, the new step and the next message are saved in one transaction, then sent. A failure of the network sends it later, in the same order.
  - title: Silence is an answer too
    details: A reminder in an hour, the end in a day. The time is counted from the moment the question has come, not from the moment it was thought of.
  - title: One scenario, any messenger
    details: Twelve answers where only three buttons fit become a numbered list, and "11" is understood. Nothing is cut in silence.
  - title: Tested without a messenger
    details: Talk goes through a scenario in memory. Explorer presses every button by itself and finds dead ends, exceptions and texts that nobody has translated.
  - title: No messenger, framework or database inside
    details: PHP 8.3+, a PSR-20 clock and interfaces. Telegram is a package beside it; for another messenger you write a channel of four methods.
---
