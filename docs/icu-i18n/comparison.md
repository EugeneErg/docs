---
aside: false
pageClass: comparison-page
---

# Comparison

Tools that put machine translation into the localization of a PHP application come in a few kinds: hosted translation platforms, open-source platforms you can host, translators of one framework's files, and plain clients of a translation service. The table compares this library with one of each. The other tools' columns say what they state about themselves, **as of December 12, 2026**; they change, so check their pages before you decide.

## Features

| | **This library** | [Crowdin](https://crowdin.com), [Lokalise](https://lokalise.com), [Phrase](https://phrase.com) | [Weblate](https://weblate.org) | [kargnas/laravel-ai-translator](https://github.com/kargnas/laravel-ai-translator) | [Loco Translate](https://wordpress.org/plugins/loco-translate/) | A script calling DeepL |
|---|---|---|---|---|---|---|
| What it is | a library with commands for frameworks | hosted translation platforms | a translation platform, hosted or on your server | an Artisan command that translates Laravel language files | a WordPress plugin: an editor of translation files in the admin | your own code |
| Where it runs | your repository, your CI | their service | their service or your server | your Laravel app | your WordPress admin | your machine |
| Cost | the provider's, or free | paid plans | free on your server, or paid hosting | the provider's | free plugin, the provider's | the provider's |
| Machine translation | any provider, tried in order | ✅ | ✅ | language models; Claude recommended | DeepL, Google, Microsoft, Lecto AI | one provider |
| What a machine provider gets of an ICU plural | each variant, arguments as placeholders | depends on the service | depends on the setup | not stated | not stated | the raw message, often broken |
| Translation memory | ✅ in your database | ✅ | ✅ | not stated | not stated | ❌ |
| Frameworks | Laravel, Symfony, CodeIgniter, Yii, WordPress, any PHP | any, through file uploads or integrations; Symfony has `translation:push` and `translation:pull` | any, through your repository | Laravel | WordPress | any |
| Your files updated where they are | ✅ comments, order, states kept | through their repository integration | commits to your repository | Laravel `lang/` files | PO and MO of themes and plugins | usually rewritten |
| An editor for translators, roles, discussion | ❌ Poedit or any editor, or one of these | ✅ | ✅ | ❌ | an editor in the admin | ❌ |

"Not stated" means the tool's own pages do not say it, not that it cannot do it.

The platforms are made for teams of translators; this library is for a developer who wants the other languages filled, checked and kept in step without a service. They also combine: Symfony pushes the files this library wrote to Crowdin, Loco, Lokalise, Phrase or PoEditor with its translation providers, and the XLIFF and PO it writes are what any of them imports.

## When to pick something else

- **A team of professional translators works on the texts**, with roles, discussion and screenshots: Crowdin, Lokalise or Phrase, or Weblate on your own server.
- **Only Laravel, only a language model, and nothing to keep in a database**: one of the Laravel AI translators such as kargnas/laravel-ai-translator is a single Artisan command.
- **A WordPress site whose owner translates in the admin**, suggestion by suggestion: Loco Translate with a DeepL, Google or Microsoft key.
- **Content, not interface texts** — posts, pages, products: a multilingual content plugin or service; this library translates messages and language files.
- **You need a library with years of use**: this one has one maintainer and is young; the platforms above have years of production behind them.
