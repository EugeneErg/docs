# Laravel

[`laravel-icu-i18n-translate`](/icu-i18n/packages/laravel) stores the translator's data in your database with Eloquent and
binds `Translator` in the container.

With the free Google provider, in five minutes:

```bash
composer require eugene-erg/laravel-icu-i18n-translate eugene-erg/laravel-google-informal-icu-i18n-translate
php artisan migrate                             # the translation memory
php artisan lang:publish                        # a new app has no lang/ yet: Laravel's own files, in English
php artisan i18n:sync --locale=de --locale=fr   # writes lang/de and lang/fr from lang/{fallback locale}
```

[`laravel-google-informal-icu-i18n-translate`](/icu-i18n/packages/laravel-google-informal) registers Google Translate
as a provider, no key needed: good for drafts. It refuses addresses it takes for a data centre (CI runners, some
servers): there, and for production, put another provider first.

After an update of the package run `php artisan migrate` again: a new version may bring a migration.

## Providers and formats

The `php` and `json` formatters are registered by default, with the Laravel syntax. Register your providers in a
service provider of your app; if you bind your own list of formatters, keep these two in it:

```php
use EugeneErg\IcuI18nTranslator\FormatterInterface;
use EugeneErg\IcuI18nTranslator\TranslatorInterface;
use EugeneErg\JsonFormatterIcuI18nTranslator\JsonFormatter;
use EugeneErg\LaravelSyntaxIcuI18nTranslator\LaravelSyntax;
use EugeneErg\PhpArrayFormatterIcuI18nTranslator\PhpArrayFormatter;

$this->app->singleton(TranslatorInterface::class . '[]', fn () => [app(MyProvider::class)]);

$this->app->singleton(FormatterInterface::class . '[]', fn () => [
    'php' => new PhpArrayFormatter(new LaravelSyntax()),   // lang/en/*.php
    'json' => new JsonFormatter(new LaravelSyntax()),      // lang/en.json
]);
```

`LaravelSyntax` keeps Laravel's `:name` placeholders and `apple|apples` plurals as they are in your files.

Plurals get the forms of each language: English has two, Russian three. In a line
`'{0} Your cart is empty|{1} :count item|[2,*] :count items'` the Russian form for 3 is translated from "2 items", not
from ":count items", so the provider declines it as Russian declines 2: `trans_choice()` then shows «3 товара»,
«5 товаров», «21 товар». A translation that lost the number is not taken: the form keeps the text of `[2,*]`.

## Translating lang/

```bash
php artisan vendor:publish --tag=icu-i18n-config   # config/icu-i18n.php: source, locales, formats
php artisan i18n:sync                              # every language of icu-i18n.locales
php artisan i18n:sync --locale=de --dry-run        # what would be written
php artisan i18n:sync --show-machine               # which keys a provider translated
php artisan i18n:sync --retranslate=checkout       # translate the messages with a word again
```

- The source is `lang/{source}/**/*.php` and `lang/{source}.json`; `lang/vendor/` is left alone.
- A missing file is created; an existing one is read first, so what a person wrote there is kept and only the
  missing texts are translated.
- Files are written over themselves: comments, key order and layout stay.
- PHP and JSON files cannot mark machine translations: review them before you commit. A text you correct in the
  file becomes a person's on the next run.
- A translation that cannot be a Laravel line — a provider put `|` into it, say — does not stop the command: it is
  left out of its file (Laravel shows the source language for it), the rest is written, and the command lists it as
  `Not written: key of file — reason` and exits with 1, so CI sees it. Write it into the file by hand: the next run keeps it.

Keys your code no longer uses are translated as well, for the command does not read the code: find them with a linter, see
[Unused and missing keys](/icu-i18n/recipes#unused-and-missing-keys-of-a-laravel-app).

One text may need two translations: "Open" of a menu and "Open" of an order. Say what a message is about by its Laravel
key, `*` for any part of it, in `config/icu-i18n.php`:

```php
'contexts' => [
    'orders.status.*' => 'state of an order',
    '*.button' => 'command on a button',
],
```

The messages that got a new context are translated again on the next run. The command names the patterns no message has.

Names that stay as they are, and terms with a translation of their own, are the [glossary](/icu-i18n/glossary):

```php
'glossary' => [
    'keep' => ['Acme Pay', 'GitHub'],
    'terms' => ['checkout' => ['ru' => 'оформление заказа', 'de' => 'Kasse']],
],
```

The command is a wrapper of `LangSync`, which your code can call too:

```php
use EugeneErg\LaravelIcuI18nTranslate\Sync\LangSync;

foreach (app(LangSync::class)->sync('en', ['ru', 'de'])->files as $file) {
    // $file->path, $file->action, $file->machineKeys, $file->unwritten
}
```

## Messages at runtime

```php
$translator = app(\EugeneErg\IcuI18nTranslator\Translator::class);

$translator->translateMessage('{count, plural, one {# file} other {# files}}', ['count' => 3], 'ru', 'en');
// translated once, then read from the database
```
