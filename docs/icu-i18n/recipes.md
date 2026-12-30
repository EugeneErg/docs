# Recipes

## A new Laravel app in two more languages

```bash
composer require eugene-erg/laravel-icu-i18n-translate eugene-erg/laravel-google-informal-icu-i18n-translate
php artisan migrate                             # the translation memory
php artisan lang:publish                        # a new app has no lang/ yet: Laravel's own files, in English
php artisan i18n:sync --locale=de --locale=fr   # writes lang/de and lang/fr
php artisan i18n:sync --show-machine            # which keys a provider translated: review them
```

`:name` placeholders are never translated, and `'{0} Your cart is empty|{1} :count item|[2,*] :count items'` comes back in Russian with three forms. The free Google provider is for drafts: put a paid one first for what ships. See [Laravel](/icu-i18n/laravel).

## A language model first, DeepL behind it

```php
$translator = new Translator(
    // … the repositories, the parser and the formatters, as in Getting started
    translators: [$claude, $deepl],   // tried in order
);
```

The model gets whole messages with their context and notes and answers in the forms of the target language; what it cannot translate, or translates with other arguments, goes to DeepL variant by variant. Each provider is made as its package page shows: [Claude](/icu-i18n/packages/claude), [any language model](/icu-i18n/packages/llm), [DeepL](/icu-i18n/packages/deepl). See [Translation providers](/icu-i18n/providers).

## Translations in CI

Run the sync in CI and commit what it writes: the files in git are your translations, and a text is sent to a provider once, so a run with nothing new costs nothing.

```bash
php artisan i18n:sync --dry-run        # which files would be written
php artisan i18n:sync --show-machine   # write them, and list the keys a provider made
```

A translation that cannot be a Laravel line (a provider put `|` into it) is left out of its file and listed as `not written: key — reason`; the rest is written, and the command exits with 1, so the job fails where you see it.

The same commands exist for Symfony (`bin/console icu-i18n:sync`), CodeIgniter (`php spark icu-i18n:sync`), Yii (`./yii icu-i18n:sync`) and WordPress (`wp icu-i18n sync`). The free Google endpoint refuses addresses it takes for a data centre, CI runners among them: there, put another provider first.

## Unused and missing keys of a Laravel app

`i18n:sync` works with the files of `lang/`, not with your code: a key no view uses is translated, and paid for, like any other, and a key that is used but not in `lang/` is not translated at all. A linter compares the two; [`fidum/laravel-translation-linter`](https://github.com/fidum/laravel-translation-linter) reads both `lang/*.php` and `lang/*.json`:

```bash
composer require --dev fidum/laravel-translation-linter
php artisan translation:missing   # used in the code, not in lang/
php artisan translation:unused    # in lang/, not found in the code
```

It checks `en`; another source language is `locales` in its configuration (`php artisan vendor:publish --tag=translation-linter-config`).

**Look before you delete.** A linter does not see a key made at run time: for `__("shop.status.$status")` it calls `shop.status.new` unused, and `shop.status.$status` missing. Delete what is really unused and add what is really missing, in the source language, and only then have the rest remembered, in files to commit:

```bash
php artisan translation:unused --generate-baseline
php artisan translation:missing --generate-baseline
```

The other languages need no work: the next `i18n:sync` does the same there. A key the source no longer has is removed, a new one is translated.

In CI the linter goes first, so a forgotten key stops the job before a provider is asked:

```bash
php artisan translation:missing && php artisan translation:unused && php artisan i18n:sync
```

[`zeerats/laravel-lang-lint`](https://packagist.org/packages/zeerats/laravel-lang-lint) can delete the keys itself: `lang:unused --prune --locale=en`. It checks PHP files only, and writes the file anew, without its comments. Name the keys made at run time in `assume_used` of its configuration first, or it deletes them.

## A folder of files without a framework

```php
use EugeneErg\SyncIcuI18nTranslator\CatalogSync;
use EugeneErg\SyncIcuI18nTranslator\FilePattern;

$sync = new CatalogSync($translator, __DIR__, [
    new FilePattern('lang/{locale}.json', 'json', 'lang/*.json'),
]);

foreach ($sync->sync('en', ['de', 'fr'])->files as $file) {
    echo $file->path, ' ', $file->action->name, ' ', count($file->machineKeys), " machine\n";
}
```

A missing file is created; an existing one is read first, so what a person wrote there stays and only the missing texts are translated. See [`sync`](/icu-i18n/packages/sync).

## Review in Poedit

Use PO (or XLIFF, or a String Catalog): those formats mark machine translations.

```php
file_put_contents('locale/de.po', $translator->getFile('po', 'messages', 'de'));
```

A provider's text is written as `#, fuzzy`. The reviewer clears the flag of what they checked and corrects the rest; importing the file back approves the cleared texts and replaces the corrected ones:

```php
$translator->importTranslations('po', 'messages', file_get_contents('locale/de.po'), 'de');
```

## Approve after review, in code

Formats without a mark — JSON, PHP arrays, YAML, Android — are reviewed in the diff. When the diff is checked:

```php
$translator->approveMachineTranslations(null, 'de');   // every message: the texts stay, they become a person's
```

A file the translator wrote and someone edited is imported with `mode: ImportMode::Changes`: only the edited texts become a person's.

## A better provider for what a machine made

```php
$translator->deleteMachineTranslations(null, 'ru');   // a person's translations stay
```

The removed ones are translated again the next time a file or message asks for them — by the providers you have now.

## Translations from an agency or another tool

```php
$result = $translator->importTranslations('xliff', 'messages', $agencyFile, 'de');

$result->imported;   // the keys taken
$result->skipped;    // key => why not: other arguments, other markup, no such message…
```

Texts are matched by keys, and no provider is called. A file from another machine tool is imported with `mode: ImportMode::Machine`, so its texts stay marked for review. From a String Catalog only some languages are taken with `only: ['de']`.

## A WordPress plugin or theme

```bash
wp i18n make-pot wp-content/plugins/shop wp-content/plugins/shop/languages/shop.pot
wp icu-i18n sync wp-content/plugins/shop --locale=de_DE,fr_FR
```

The `.po` files get the provider's texts as `fuzzy` for review in Poedit or Loco; the `.mo` and `.l10n.php` files are written from them with the machine translations in, so the site shows them at once. See [WordPress](/icu-i18n/wordpress).
