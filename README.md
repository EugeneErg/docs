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
`php scripts/check-open-api-examples.php path/to/vendor/autoload.php`.
