# Symfony, CodeIgniter and Yii

The three packages are built the same way: the translation memory in your database through
[Doctrine DBAL](/icu-i18n/packages/dbal), the translator in the container, a command that creates the tables and one that
translates the language files with [`sync`](/icu-i18n/packages/sync). What a person changed in a written file is kept;
only what is missing is translated. [Laravel](/icu-i18n/laravel) has its own package, on Eloquent.

| | Symfony | CodeIgniter 4 | Yii 3 |
|---|---|---|---|
| Package | [`symfony-icu-i18n-translator`](/icu-i18n/packages/symfony) | [`codeigniter-icu-i18n-translator`](/icu-i18n/packages/codeigniter) | [`yii-icu-i18n-translator`](/icu-i18n/packages/yii) |
| Registered by | the bundle, in `config/bundles.php` | CodeIgniter's module discovery | yiisoft/config |
| Database | a DBAL connection of DoctrineBundle | a group of `app/Config/Database.php`, or a DBAL URL | a DBAL URL, else SQLite in `@runtime` |
| Files | `translations/*+intl-icu.{locale}.yaml` and `.xlf` | `app/Language/{locale}/*.php` | `messages/{locale}/*.php` |
| Languages | `icu_i18n.locales` | `App::$supportedLocales` | `locales` of the params |
| Providers | services tagged `icu_i18n.provider` | `IcuI18n::providers()` | `providers` of the params |
| Tables | `bin/console icu-i18n:install` | `php spark icu-i18n:install` | `./yii icu-i18n:install` |
| Translate the files | `bin/console icu-i18n:sync` | `php spark icu-i18n:sync` | `./yii icu-i18n:sync` |

After an update of the package run the command of the tables again: it brings them up to date.

The command that translates takes `--source`, `--locale`, `--dry-run` (which files would be written), `--show-machine` (which
keys a provider translated, to review them) and `--retranslate` (a word of the [glossary](/icu-i18n/glossary), to translate
its messages again); `install --dump-sql` prints the statements for a migration of yours.

The files of each framework hold ICU messages already — Symfony's `+intl-icu` catalogs, CodeIgniter's `lang()`,
Yii's `IntlMessageFormatter` — so the framework reads the written files as they are.
