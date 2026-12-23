---
layout: home

hero:
  name: Auths
  text: Sign-in for PHP, without a framework
  tagline: 'A code by email, Google, a Telegram bot or a password: each answers who the person is. Users, sessions and texts stay in your application.'
  actions:
    - theme: brand
      text: Get started
      link: /auths/getting-started
    - theme: alt
      text: Why this library?
      link: /auths/why
    - theme: alt
      text: Comparison
      link: /auths/comparison

features:
  - title: Four ways, one answer
    details: A code sent to an address, OAuth and a message to a bot all give a Proof that the person owns the address. A password gives the user.
  - title: No address without a proof
    details: attach() and ownerOf() take a Proof, so an address nobody has confirmed cannot be tied to an account.
  - title: Does not tell who has an account
    details: Sending a code never looks for a user, and a wrong code, an expired one and an unknown one are the same error.
  - title: Guesses are counted
    details: Five attempts for a code, five codes an hour for an address, ten passwords in 15 minutes for a login, counted before they are checked.
  - title: A leaked database lets nobody in
    details: Codes, states and browser tokens are stored as hashes; the hash of a short code has a key that is kept elsewhere.
  - title: Nothing but PSR-20
    details: PHP 8.3+ and a clock. No framework, no HTTP client, no tables of its own; PHPStan at max.
---
