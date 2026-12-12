# Why the ICU i18n translator

An application is usually written in one language, and the others start as machine translations that a person checks. The usual ways to get there both lose something:

- **Send the strings to a translation service yourself.** A script that calls DeepL or a language model gets `{count, plural, one {# item} other {# items}}` as one string and often gives it back broken: a renamed argument, a lost selector, English plural forms in a language that has four. Every run pays again for texts that were translated last time.
- **Use a hosted translation platform.** Crowdin, Lokalise or Phrase do pre-translation, memory and review well, but the work lives in their service, and they are made for teams of translators.

This library does the machine part inside your repository and your CI, and keeps the files you already have:

```bash
composer require eugene-erg/laravel-icu-i18n-translate eugene-erg/laravel-google-informal-icu-i18n-translate
php artisan migrate
php artisan i18n:sync --locale=de --locale=fr   # writes lang/de and lang/fr from lang/en
```

What you get:

- **ICU messages stay valid.** A provider never sees the selectors. Every variant is translated on its own, arguments and tags are placeholders that must come back once each, and the target language gets its own plural forms — `few` and `many` for Russian, only `other` for Japanese. See [How it works](/icu-i18n/overview).
- **Any provider, in order.** A language model for whole messages, DeepL, Google Cloud, Azure, Amazon, LibreTranslate on your own server, or the free Google endpoint for drafts. What one gets wrong goes to the next. See [Translation providers](/icu-i18n/providers).
- **Asked once.** Every translation is stored: a text is sent to a provider once per language, and a re-run costs nothing.
- **Review, not blind trust.** Machine translations are marked where the format can say it — PO `fuzzy`, XLIFF and String Catalog states — and clearing the mark in Poedit or Xcode approves the text. A text a person wrote is never translated again. See [Machine translations and review](/icu-i18n/review).
- **Your files, updated in place.** JSON, PHP arrays, PO, XLIFF, String Catalogs and Android resources are written over themselves: comments, key order and states stay. YAML, MO and WordPress `.l10n.php` are written anew. See [Choosing a format](/icu-i18n/formats).
- **Your framework in one command.** [Laravel](/icu-i18n/laravel), [Symfony, CodeIgniter and Yii](/icu-i18n/frameworks), [WordPress](/icu-i18n/wordpress), or any folder of files with [`sync`](/icu-i18n/packages/sync).

## When not to use it

- **Texts that must not be shown before a professional translated them** — legal, medical, contracts — unless nothing ships until a person cleared every mark.
- **What your users write, translated at run time for other users.** It can do it (`translateMessage()`), but that is a provider call on a page view and an unreviewed text in front of a user.
- **Displaying messages.** Formatting is the job of `intl`'s `MessageFormatter` or your framework's translator; this library fills the files they read.
- **A team of translators that needs an editor, roles and discussion.** That is what Crowdin, Lokalise, Phrase or Weblate are for. The two combine: this library writes the XLIFF and PO files they import.

How it compares with translation platforms, Laravel AI translators and Loco Translate: [Comparison](/icu-i18n/comparison).
