---
layout: home

hero:
  name: ICU i18n translator
  text: Machine translation of ICU messages, for PHP
  tagline: Write your texts in one language. Plurals, selects and arguments are translated variant by variant, checked, stored — and written back into the files your app already has.
  actions:
    - theme: brand
      text: Get started
      link: /icu-i18n/getting-started
    - theme: alt
      text: Why this library?
      link: /icu-i18n/why
    - theme: alt
      text: Comparison
      link: /icu-i18n/comparison

features:
  - title: ICU MessageFormat, all of it
    details: plural, select, selectordinal, numbers and dates. Each language gets its own plural forms — Russian gets few and many where English has only one and other.
  - title: Providers cannot break a message
    details: Arguments, and the tags of XML texts, go to providers as placeholders that must come back. A provider that loses one is skipped for the next.
  - title: Your files, your formats
    details: JSON, PHP arrays, YAML, gettext PO, XLIFF, Apple String Catalogs, Android resources. Files are updated in place — comments, order and states stay.
  - title: A translation memory
    details: Every translation is stored and reused. A provider is asked once per text and language; what a person wrote is never overwritten by a machine.
  - title: Review built in
    details: Machine translations are marked as such in the files that can say it (PO fuzzy, XLIFF and Xcode states); clearing the mark in an editor approves the text.
  - title: Your framework in one command
    details: Laravel, Symfony, CodeIgniter, Yii and WordPress — one command translates the language files into every language, keeping what is already there.
---
