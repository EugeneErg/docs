---
layout: home

hero:
  name: Telegram Bot API client
  text: A typed PHP client for Telegram bots
  tagline: The rules of the Bot API live in the types, not in the docs. If it compiles and passes PHPStan, Telegram will not reject it for a mistake the types could catch.
  actions:
    - theme: brand
      text: Get started
      link: /telegram/getting-started
    - theme: alt
      text: Why this library?
      link: /telegram/why
    - theme: alt
      text: Comparison
      link: /telegram/comparison

features:
  - title: The whole Bot API
    details: All 194 methods and every field of Bot API 10.5 through a domain model. A daily check opens a pull request as soon as Telegram publishes a new version.
  - title: Invariants in the types
    details: A button does exactly one thing, callback data is 1–64 bytes, an album holds 2–10 items, a video note cannot be sent by URL. Mistakes fail at construction, before a request is sent.
  - title: Message = envelope + content
    details: $message->content instanceof Text guarantees text. Service events are classes of their own. Whatever the model does not know yet arrives with its raw data instead of being lost.
  - title: No hidden waiting
    details: Nothing is retried unless you ask, and nothing sleeps behind your back. Errors say what happened — RequestNotSentException means a retry is safe — and opt-in retries repeat only what cannot send a message twice. The token never reaches logs or exceptions.
  - title: Standards, not lock-in
    details: Any PSR-18 HTTP client (a cURL one is built in), PSR-3 logging, updates as PSR-14 events. Long polling or webhooks.
  - title: Strictly checked
    details: PHP 8.2+, PHPStan at max with strict rules, about 500 tests including end-to-end ones with real cURL and live tests against Telegram.
---
