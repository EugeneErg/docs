# Glossary

A project has words of its own: names that stay as they are, and terms that must be translated the same way everywhere.
Say them once:

```php
use EugeneErg\IcuI18nTranslator\Glossary;

$translator = new Translator(
    // …
    glossary: new Glossary(
        keep: ['Acme Pay', 'GitHub'],
        terms: ['checkout' => ['ru' => 'оформление заказа', 'de' => 'Kasse']],
    ),
);
```

It lives in your code or configuration, so a change of it is reviewed like any other.

## Names

`keep` is a guarantee, whatever the provider: the translator puts a placeholder in place of the name, as it does for
`{count}`, and the name back into the translation. A language model that gets a whole message sees its names; an answer
that lost one is not taken.

A name is found as it is written, as a whole word: `Acme` is not found in "Acmeology" or "acme". It is found in writings
without spaces: 使用GitHub登录.

## Terms

`terms` are given to the provider with the texts that have them, and only the provider can put them into the case and
the number a sentence needs. So they are a request, and how well it is followed depends on the provider:

| Provider | Terms |
|---|---|
| [Language models](/icu-i18n/packages/llm), [Claude](/icu-i18n/packages/claude) | ✅ yours, only those each text has |
| [DeepL](/icu-i18n/packages/deepl) | a glossary made in your DeepL account: `glossary:` |
| [Google Cloud](/icu-i18n/packages/google-cloud) | Advanced: a glossary made in your project |
| [Amazon](/icu-i18n/packages/amazon) | custom terminologies made in your account |
| Azure, LibreTranslate, Google without a key | ❌ names only |

A term is found in any case, as a whole word: "checkouts" is another word, give it too. A translation for `pt` is for
`pt_BR` as well, when that has none of its own.

## In a framework

| | Where | Translate a word again |
|---|---|---|
| [Laravel](/icu-i18n/laravel) | `glossary` of `config/icu-i18n.php` | `php artisan i18n:sync --retranslate=checkout` |
| [Symfony](/icu-i18n/packages/symfony) | `icu_i18n.glossary` | `bin/console icu-i18n:sync --retranslate=checkout` |
| [Yii](/icu-i18n/packages/yii) | `glossary` of the params | `./yii icu-i18n:sync --retranslate=checkout` |
| [CodeIgniter](/icu-i18n/packages/codeigniter) | `$keep` and `$terms` of `Config\IcuI18n` | `php spark icu-i18n:sync --retranslate checkout` |
| [WordPress](/icu-i18n/wordpress) | the filter `icu_i18n_translator_glossary` | `wp icu-i18n sync <path> --retranslate=checkout` |

## After a change

What is translated already does not change by itself: a new word would otherwise send every text to a paid provider.
`--retranslate` has the machine translations of the messages with a word made again:

- what people wrote or approved stays;
- the providers are asked before any file is written, and what they do not translate keeps its old translation;
- who made a text is what the translator remembers in its database: with an empty one, every text of your files is a
  person's, and nothing is translated again.

In code, for one file:

```php
$translator->deleteMachineTranslationsOfFile('messages', 'ru', ['checkout']);
$translator->getFile('json', 'messages', 'ru');   // translated again
```
