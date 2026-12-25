# EugeneErg docs

The documentation of every PHP library of [EugeneErg](https://github.com/EugeneErg), in one site with one navigation:
https://eugeneerg.github.io/docs/

| Product | Section |
|---|---|
| Assert — composable validation rules | [`docs/assert`](docs/assert) |
| Collections — immutable typed collections | [`docs/collections`](docs/collections) |
| ICU i18n translator — machine translation of ICU messages | [`docs/icu-i18n`](docs/icu-i18n) |
| OpenAPI — OpenAPI documents as PHP objects | [`docs/open-api`](docs/open-api) |
| Regular expression — strings from PCRE patterns | [`docs/regex`](docs/regex) |
| Telegram Bot API client — a typed client for bots | [`docs/telegram`](docs/telegram) |
| Auths — sign-in without a framework | [`docs/auths`](docs/auths) |
| Dialogs — scripted dialogs in messengers | [`docs/dialogs`](docs/dialogs) |
| Preparer — SQL queries as typed objects | [`docs/preparer`](docs/preparer) |
| Framework — an application assembled from these libraries | [`docs/framework`](docs/framework) |

Standards, apart from the products: [`docs/standards`](docs/standards) — what goes between a front and a server of Sync, and the schema of a server.

Every product follows the same structure: [STRUCTURE.md](STRUCTURE.md). The products, their sidebars and their
packages are listed once, in [`scripts/products.mjs`](scripts/products.mjs).

The guides live here. A package page is built from the readme of the package's repository, so a package is
documented in one place; the site is rebuilt every night to follow them. The regex playground loads the latest
releases of its libraries the same way.

```bash
npm ci
npm run dev                                   # readmes and libraries from GitHub
READMES_FROM=~/src LIBRARY_FROM=~/src npm run dev   # from local clones in ~/src/<repo>
npm run structure                             # check every product against STRUCTURE.md
```

Before publishing, CI also runs every PHP example of the OpenAPI pages against the released package:
`php scripts/check-open-api-examples.php path/to/vendor/autoload.php`. Those of the Preparer pages are run on PostgreSQL and
MySQL, and the SQL and the rows shown under them are compared: `scripts/check-preparer-examples.php` (with `WRITE=1` it
writes them).

How the packages build on each other is never written by hand: `scripts/fetch-relations.mjs` (`npm run relations`)
reads the `composer.json` of every package, for the panel of each package page and the map (`docs/map.md`). A
package of ours that another requires and `products.mjs` does not list is left out, with a warning on the run.
Libraries without a section yet are in `unlisted` there.

## Translations

The site is translated with the [ICU i18n translator](https://github.com/EugeneErg/ICU-i18n-translator) itself — a
demonstration of it — into the languages of
`i18n/languages.json`. The provider of `php bin/translate.php` is the first that is set up:
[Azure AI Translator](https://github.com/EugeneErg/azure-icu-i18n-translator) (`AZURE_TRANSLATOR_KEY`), a language
model behind an OpenAI-compatible API ([llm](https://github.com/EugeneErg/llm-icu-i18n-translator): `LLM_API_KEY`,
free models of OpenRouter by default), or the free Google endpoint
([google-informal](https://github.com/EugeneErg/google-informal-icu-i18n-translator)):

- every page has a PO catalog per language, `i18n/{language}/…/{page}.po`: the memory of its translations;
- the page in a language, `docs/{language}/…`, is the English page with its texts translated
  ([markdown-formatter](https://github.com/EugeneErg/markdown-formatter-icu-i18n-translator)), written anew from the
  catalog by `php bin/translate.php` ([sync](https://github.com/EugeneErg/sync-icu-i18n-translator)) and not kept in git;
- the words of the theme — menus, sidebars, taglines, labels, the notices — are written to
  `docs/.vitepress/locales/en.json` from `scripts/products.mjs` (`npm run words`), have a catalog per language,
  `i18n/{language}/theme.xlf` (XLIFF: they are keyed and grouped), and `docs/.vitepress/locales/{language}.json` is
  written from it over `en.json` (a JSON file cannot say a text is a machine's: read back, every machine translation
  in it would become a person's).

A text a provider translated is `fuzzy` in its catalog, and its page shows a notice with a link to the English page and
to the catalog. **To correct a translation**, edit its `msgstr` in the catalog (Poedit, or "Edit this page" on the
site) and remove the `fuzzy` mark: the text is then a person's and is never translated again.

The catalogs in git are the translations, made once: the build translates nothing (Deploy runs
`php bin/translate.php --offline`), and a text the catalogs do not have stays in English on the site until a run
with a provider translates it. The free Google endpoint refuses GitHub's runners whatever the headers (it answers "Too Many Requests" to the
first request: it goes by the address), so runs on GitHub use a free language model of OpenRouter.

### Adding a language

Anyone can ask for a language with the issue form **Add a language** — the notice of a page translated in the
browser links to it, filled in. The workflow `language.yml` (or Actions → Add a language → Run workflow) runs
`php bin/translate.php --language=<code>`: the catalogs of every page in the language, added to
`i18n/languages.json` and `.gitignore`, in a pull request that closes the issue.

**A language is translated once**, however many ask for it: a run claims it on the branch `language/<code>` with a
push only one run can make — it creates the branch, or moves it on from the commit it read. A request for a language
the site has, or one claimed by an open pull request or a running workflow, is answered with a link to it and closed.

**Free, a day at a time.** OpenRouter's free models answer 50 requests a day (1,000 once $10 of credits were ever
bought); a language takes about one request per page, some 140 for the whole site, so about three nights. A run stopped by the limit keeps the catalogs it wrote
on the branch, and the run of the next night goes on from there; closing and reopening the issue does the same at
once. A language whose pull request was closed without merging is left alone until someone asks for it again.

**Kept up to date.** Every night, before a new language, the languages the site has are brought up to date: what
is new in English (a README changed) is translated into them — a few requests, the catalogs being the memory — in
the pull request "Update translations"; nothing new, no pull request. Until it is merged the next nights add nothing
to it; a run stopped by the limit of the day goes on from its catalogs the next night.

**Without anyone asking.** A night with nothing left unfinished and no language pull request waiting for its merge
takes the next language of `i18n/queue.json` — the languages most people read, in order — that the site has not and
that was not turned down. So the site grows by about a language a night, no faster than its pull requests are merged;
reorder or edit the queue to choose which come first.

Setup, once: an OpenRouter account and API key (no card), as the secret `OPENROUTER_API_KEY`; and "Allow GitHub
Actions to create and approve pull requests" in Settings → Actions → General. The free models come and go: the
variable `LLM_MODELS` (comma-separated ids) replaces the list in `bin/translate.php`. A pull request opened by a
workflow does not start the other workflows: its build runs once it is merged.

On your machine, `php bin/translate.php --language=de` does the same with whichever provider answers.

### Any other language, in the browser

One language menu (`LanguageMenu.vue`, `LanguageScreen.vue` on small screens — in place of the theme's own, by the
aliases in `config.mts`) lists the languages the site is translated into, those translated in this browser before,
and takes any other language Google knows, by its name or code. A language of `i18n/languages.json` opens its pages;
any other is translated page by page **in the visitor's browser, by the same
translator**: PHP 8.3 compiled to WebAssembly ([php-wasm](https://github.com/WordPress/wordpress-playground), with
`intl`) runs `wasm/translate.php` — core, Markdown formatter and the free Google endpoint, packed with its
`vendor/` into `translator.phar` (`wasm/build.php`) — over the English page (`docs/public/sources/`, copied by
`npm run sources`). The browser lends it only the network: PHP's HTTP requests go to `fetch()`.

- The first page loads the runtime, about 20 MB (PHP, `intl`, ICU data); the browser caches it.
- The memory of translations (SQLite) is kept in IndexedDB, and a translated page in `localStorage`: the next visit
  shows it at once, and a text met before is not asked again.
- Only PHP 8.3 is built in: the other versions of `@php-wasm/web` are left out (`docs/.vitepress/live/stub.ts`).
- The page content is translated; the menus, the sidebar and the outline stay in English.
- The regex playground and the translator share the runtime package (`@php-wasm/web-8-3`).

```bash
npm ci && composer install && composer install --working-dir=wasm --no-dev
npm run prepare-site               # structure, readmes, library, words of the theme, English sources
php bin/translate.php --offline    # the pages in other languages from the catalogs; without --offline, translated
php -d phar.readonly=0 wasm/build.php
npx vitepress dev docs
```

The catalogs of the ICU i18n section came from the site it had before, icu-i18n-docs, with their links moved
under `/icu-i18n/`: a text the pages still have keeps its translation.
