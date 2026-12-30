// The single registry of the site: every product, its guide pages and its packages.
// The navigation, the sidebars, the package pages and the home page are all built from it,
// and scripts/check-structure.mjs checks every product against it and against STRUCTURE.md.
//
// Every product has the same skeleton (see STRUCTURE.md):
//   Introduction  why, comparison, getting-started       (fixed, the same for every product)
//   guide         groups of topic pages                  (the product's own)
//   Practice      recipes, then the product's extras     (recipes fixed, extras optional)
//   Packages      packages/ — one page per package, built from its readme; `guide` is the guide page that tells
//                 what the package is for, linked from its page; `reference` are the pages of docs/ in the repository
//                 of a package whose readme does not hold everything, each a page beside the readme
export const owner = 'EugeneErg';

export const products = [
  {
    slug: 'assert',
    name: 'Assert',
    tagline: 'Composable validation rules for PHP 8.3+',
    repo: 'Assert',
    guide: [
      { text: 'Guide', items: [
        { link: 'chains', text: 'Chains' },
        { link: 'operands', text: 'Operands and references' },
        { link: 'rules', text: 'Rules' },
        { link: 'negation', text: 'Negation' },
        { link: 'conditions', text: 'Conditions' },
        { link: 'violations', text: 'Violations' },
        { link: 'custom-rules', text: 'Custom rules' },
        { link: 'classes', text: 'Classes and objects' },
        { link: 'database', text: 'The database' },
        { link: 'containers', text: 'Writing a container' },
        { link: 'compiling', text: 'Compiling' },
        { link: 'phpstan', text: 'PHPStan' },
      ] },
      { text: 'Extensions', items: [
        { link: 'extensions', text: 'What you can add' },
        { link: 'http', text: 'HTTP' },
        { link: 'open-api', text: 'OpenAPI' },
        { link: 'countries', text: 'Rules of countries' },
        { link: 'guards', text: 'Arguments of a function' },
        { link: 'testing', text: 'Testing' },
      ] },
      { text: 'An application', items: [
        { link: 'environment', text: 'Settings from the environment' },
        { link: 'container', text: 'Services and their wiring' },
      ] },
      { text: 'Frameworks', items: [
        { link: 'frameworks', text: 'What each package does' },
        { link: 'laravel', text: 'Laravel' },
        { link: 'symfony', text: 'Symfony' },
      ] },
    ],
    extras: [],
    packages: [
      { title: 'Core', packages: [
        { slug: 'assert', repo: 'Assert', name: 'eugene-erg/assert', summary: 'Composable validation rules with references between fields and structured violations.' },
      ] },
      { title: 'Rules', packages: [
        { slug: 'countries', guide: 'countries', repo: 'assert-countries', name: 'eugene-erg/assert-countries', summary: 'Phone numbers, postal codes, VAT numbers and national numbers by country.' },
        { slug: 'guard', guide: 'guards', repo: 'assert-guard', name: 'eugene-erg/assert-guard', summary: 'Arguments of a function checked in one line and given back, with types for PHPStan and Psalm.' },
      ] },
      { title: 'An application', packages: [
        { slug: 'container', guide: 'container', repo: 'assert-container', name: 'eugene-erg/assert-container', summary: 'A PSR-11 container: services built from what their constructors ask for, the whole wiring checked without building anything.' },
        { slug: 'env', guide: 'environment', repo: 'assert-env', name: 'eugene-erg/assert-env', summary: 'Settings from the environment as classes: types, limits, every error at once, secrets kept out of logs.' },
      ] },
      { title: 'Integrations', packages: [
        { slug: 'http', guide: 'http', repo: 'assert-http', name: 'eugene-erg/assert-http', summary: 'Fields of a class from the path, the query, the headers, the cookies and the body of a request, in the styles of OpenAPI.' },
        { slug: 'icu-i18n-translator', guide: 'violations', repo: 'assert-icu-i18n-translator', name: 'eugene-erg/assert-icu-i18n-translator', summary: 'Messages in any language, machine-translated with eugene-erg/icu-i18n-translator.' },
        { slug: 'open-api', guide: 'open-api', repo: 'assert-open-api', name: 'eugene-erg/assert-open-api', summary: 'Rules as OpenAPI schemas of eugene-erg/open-api and back, and classes with attributes from a document.' },
        { slug: 'phpunit', guide: 'testing', repo: 'assert-phpunit', name: 'eugene-erg/assert-phpunit', summary: 'Rules as assertions of PHPUnit and expectations of Pest, every violation in the failure.' },
      ] },
      { title: 'Frameworks', packages: [
        { slug: 'laravel', guide: 'laravel', repo: 'assert-laravel', name: 'eugene-erg/assert-laravel', summary: 'Form requests checked and built by Assert, its rules among those of Laravel, its failures as the ValidationException of Laravel.' },
        { slug: 'symfony', guide: 'symfony', repo: 'assert-symfony', name: 'eugene-erg/assert-symfony', summary: 'A constraint of the Symfony validator, for its forms too, and violations as its own.' },
      ] },
    ],
  },
  {
    slug: 'collections',
    name: 'Collections',
    tagline: 'Immutable typed collections for PHP',
    repo: 'Collections',
    guide: [
      { text: 'Guide', items: [
        { link: 'lists-sets-maps', text: 'Lists, sets and maps' },
        { link: 'domain-collections', text: 'Domain collections' },
        { link: 'static-analysis', text: 'Static analysis' },
        { link: 'json-and-frameworks', text: 'JSON and frameworks' },
        { link: 'performance', text: 'Performance' },
      ] },
    ],
    extras: [],
    packages: [
      { title: 'Core', packages: [
        { slug: 'collections', repo: 'Collections', name: 'eugeneerg/collections', summary: 'ImmutableList, ImmutableMap, ImmutableSet: element types checked at runtime and by PHPStan.' },
      ] },
      { title: 'Frameworks', packages: [
        { slug: 'symfony', guide: 'json-and-frameworks', repo: 'collections-symfony', name: 'eugeneerg/collections-symfony', summary: 'Symfony Serializer builds collections from JSON; dump() shows their elements.' },
      ] },
    ],
  },
  {
    slug: 'icu-i18n',
    name: 'ICU i18n translator',
    tagline: 'Machine translation of ICU messages, for PHP',
    repo: 'icu-i18n-translator',
    guide: [
      { text: 'Guide', items: [
        { link: 'overview', text: 'How it works' },
        { link: 'formats', text: 'Choosing a format' },
        { link: 'providers', text: 'Translation providers' },
        { link: 'glossary', text: 'Glossary' },
        { link: 'review', text: 'Machine translations and review' },
      ] },
      { text: 'Frameworks', items: [
        { link: 'laravel', text: 'Laravel' },
        { link: 'frameworks', text: 'Symfony, CodeIgniter and Yii' },
        { link: 'wordpress', text: 'WordPress' },
      ] },
    ],
    extras: [],
    packages: [
      { title: 'Core', packages: [
        { slug: 'translator', repo: 'icu-i18n-translator', name: 'eugene-erg/icu-i18n-translator', summary: 'The translator: ICU messages, translation memory, files, providers.', reference: [
          { page: 'files', text: 'Files' },
          { page: 'messages', text: 'Texts and messages from code' },
          { page: 'review', text: 'Reviewing and editing' },
          { page: 'providers', text: 'Providers' },
          { page: 'formats', text: 'File formats' },
          { page: 'storage', text: 'Storage' },
          { page: 'exceptions', text: 'Exceptions' },
          { page: 'upgrading', text: 'Upgrading' },
          { page: 'architecture', text: 'Architecture' },
        ] },
      ] },
      { title: 'File formats', packages: [
        { slug: 'json', guide: 'formats', repo: 'json-formatter-icu-i18n-translator', name: 'eugene-erg/json-formatter-icu-i18n-translator', summary: 'JSON: FormatJS, i18next, vue-i18n, Laravel lang/*.json.' },
        { slug: 'php-array', guide: 'formats', repo: 'php-array-formatter-icu-i18n-translator', name: 'eugene-erg/php-array-formatter-icu-i18n-translator', summary: 'PHP arrays, as Laravel keeps lang/en/*.php; never executed.' },
        { slug: 'yaml', guide: 'formats', repo: 'yaml-formatter-icu-i18n-translator', name: 'eugene-erg/yaml-formatter-icu-i18n-translator', summary: 'YAML, as Symfony keeps translations/*.yaml.' },
        { slug: 'po', guide: 'formats', repo: 'po-formatter-icu-i18n-translator', name: 'eugene-erg/po-formatter-icu-i18n-translator', summary: 'gettext PO: Plural-Forms, msgctxt, extracted comments, fuzzy.' },
        { slug: 'mo', guide: 'formats', repo: 'mo-formatter-icu-i18n-translator', name: 'eugene-erg/mo-formatter-icu-i18n-translator', summary: 'gettext MO, the compiled catalogs gettext, PHP and WordPress load.' },
        { slug: 'l10n-php', guide: 'formats', repo: 'l10n-php-formatter-icu-i18n-translator', name: 'eugene-erg/l10n-php-formatter-icu-i18n-translator', summary: 'WordPress .l10n.php files, read without running them.' },
        { slug: 'xliff', guide: 'formats', repo: 'xliff-formatter-icu-i18n-translator', name: 'eugene-erg/xliff-formatter-icu-i18n-translator', summary: 'XLIFF 1.2 and 2.0: notes, states, inline markup.' },
        { slug: 'xcstrings', guide: 'formats', repo: 'xcstrings-formatter-icu-i18n-translator', name: 'eugene-erg/xcstrings-formatter-icu-i18n-translator', summary: 'Apple String Catalogs: every language in one file.' },
        { slug: 'markdown', guide: 'overview', repo: 'markdown-formatter-icu-i18n-translator', name: 'eugene-erg/markdown-formatter-icu-i18n-translator', summary: 'Markdown documents translated text by text over their source, as po4a does; this site in other languages.' },
        { slug: 'android', guide: 'formats', repo: 'android-resources-formatter-icu-i18n-translator', name: 'eugene-erg/android-resources-formatter-icu-i18n-translator', summary: 'Android strings.xml: native printf resources or ICU strings.' },
      ] },
      { title: 'Message syntaxes', packages: [
        { slug: 'laravel-syntax', guide: 'formats', repo: 'laravel-syntax-icu-i18n-translator', name: 'eugene-erg/laravel-syntax-icu-i18n-translator', summary: 'Laravel :name placeholders and a|b plurals.' },
      ] },
      { title: 'Translation providers', packages: [
        { slug: 'llm', guide: 'providers', repo: 'llm-icu-i18n-translator', name: 'eugene-erg/llm-icu-i18n-translator', summary: 'Any language model: OpenAI-compatible servers, local models, command-line tools.' },
        { slug: 'claude', guide: 'providers', repo: 'claude-icu-i18n-translator', name: 'eugene-erg/claude-icu-i18n-translator', summary: 'Claude through the Anthropic API or Claude Code.' },
        { slug: 'deepl', guide: 'providers', repo: 'deepl-icu-i18n-translator', name: 'eugene-erg/deepl-icu-i18n-translator', summary: 'DeepL: context, formality, batches.' },
        { slug: 'google-cloud', guide: 'providers', repo: 'google-cloud-icu-i18n-translator', name: 'eugene-erg/google-cloud-icu-i18n-translator', summary: 'Google Cloud Translation: Basic with a key, Advanced with a service account.' },
        { slug: 'azure', guide: 'providers', repo: 'azure-icu-i18n-translator', name: 'eugene-erg/azure-icu-i18n-translator', summary: 'Azure AI Translator: regions, custom domains, Custom Translator.' },
        { slug: 'amazon', guide: 'providers', repo: 'amazon-icu-i18n-translator', name: 'eugene-erg/amazon-icu-i18n-translator', summary: 'Amazon Translate, signed without the AWS SDK.' },
        { slug: 'libretranslate', guide: 'providers', repo: 'libretranslate-icu-i18n-translator', name: 'eugene-erg/libretranslate-icu-i18n-translator', summary: 'LibreTranslate: open source, on your own server.' },
        { slug: 'google-informal', guide: 'providers', repo: 'google-informal-icu-i18n-translator', name: 'eugene-erg/google-informal-icu-i18n-translator', summary: 'The free Google Translate endpoint, for development and drafts.' },
        { slug: 'http-provider', guide: 'providers', repo: 'http-provider-icu-i18n-translator', name: 'eugene-erg/http-provider-icu-i18n-translator', summary: 'What the HTTP providers share, for a provider of yours: retries, errors, markup, batches.' },
      ] },
      { title: 'Storage and sync', packages: [
        { slug: 'dbal', repo: 'dbal-icu-i18n-translator', name: 'eugene-erg/dbal-icu-i18n-translator', summary: 'The translation memory on Doctrine DBAL: MySQL, MariaDB, PostgreSQL, SQLite.' },
        { slug: 'sync', repo: 'sync-icu-i18n-translator', name: 'eugene-erg/sync-icu-i18n-translator', summary: 'Keeps a folder of translation files in step with its source language.' },
      ] },
      { title: 'Laravel', packages: [
        { slug: 'laravel', guide: 'laravel', repo: 'laravel-icu-i18n-translate', name: 'eugene-erg/laravel-icu-i18n-translate', summary: 'Eloquent storage, the container binding and php artisan i18n:sync.' },
        { slug: 'laravel-google-informal', guide: 'laravel', repo: 'laravel-google-informal-icu-i18n-translate', name: 'eugene-erg/laravel-google-informal-icu-i18n-translate', summary: 'The Google provider registered in Laravel.' },
      ] },
      { title: 'WordPress', packages: [
        { slug: 'wordpress', guide: 'wordpress', repo: 'wordpress-icu-i18n-translator', name: 'eugene-erg/wordpress-icu-i18n-translator', summary: 'A plugin: wp icu-i18n sync translates a .pot into .po, .mo and .l10n.php; a zip for sites without Composer.' },
      ] },
      { title: 'Other frameworks', packages: [
        { slug: 'symfony', guide: 'frameworks', repo: 'symfony-icu-i18n-translator', name: 'eugene-erg/symfony-icu-i18n-translator', summary: 'A Symfony bundle: the translator as a service, providers by tags, bin/console icu-i18n:sync.' },
        { slug: 'codeigniter', guide: 'frameworks', repo: 'codeigniter-icu-i18n-translator', name: 'eugene-erg/codeigniter-icu-i18n-translator', summary: 'CodeIgniter 4: services, spark icu-i18n:sync for app/Language.' },
        { slug: 'yii', guide: 'frameworks', repo: 'yii-icu-i18n-translator', name: 'eugene-erg/yii-icu-i18n-translator', summary: 'Yii 3: params and di for yiisoft/config, ./yii icu-i18n:sync for messages/.' },
      ] },
      { title: 'Integrations', packages: [
        { slug: 'assert', repo: 'assert-icu-i18n-translator', name: 'eugene-erg/assert-icu-i18n-translator', summary: 'Validation messages of eugene-erg/assert in any language.' },
      ] },
      { title: 'Parsers', packages: [
        { slug: 'icu-message-format-parser', guide: 'overview', repo: 'icu-message-format-parser', name: 'eugene-erg/icu-message-format-parser', summary: 'ICU MessageFormat parser (on peg-parser) and assembler.' },
        { slug: 'printf-format-parser', guide: 'overview', repo: 'printf-format-parser', name: 'eugene-erg/printf-format-parser', summary: 'printf formats of C, Java (Android) and Objective-C, and their ICU equivalents.' },
        { slug: 'peg-parser', guide: 'overview', repo: 'peg-parser', name: 'eugene-erg/peg-parser', summary: 'Parsing expression grammars: a string into a tree of nodes and tokens, with the place and reason of an error.' },
        { slug: 'string-parser', guide: 'overview', repo: 'string-parser', name: 'eugene-erg/string-parser', summary: 'Superseded by peg-parser. Splits a string into a tree of regions by start and end patterns.' },
      ] },
    ],
  },
  {
    slug: 'open-api',
    name: 'OpenAPI',
    tagline: 'OpenAPI 3.0, 3.1 and 3.2 documents as PHP objects',
    repo: 'OpenApi',
    guide: [
      { text: 'The document', items: [
        { link: 'references', text: 'References' },
        { link: 'schemas', text: 'Schemas' },
        { link: 'enumerations', text: 'Enumerations' },
        { link: 'paths', text: 'Paths and operations' },
        { link: 'parameters', text: 'Parameters' },
        { link: 'security', text: 'Security' },
        { link: 'names', text: 'Names, maps and extensions' },
      ] },
      { text: 'Building and reading', items: [
        { link: 'versions', text: 'Versions' },
        { link: 'oas-32', text: 'OpenAPI 3.2' },
        { link: 'errors', text: 'Errors' },
        { link: 'reading', text: 'Reading documents' },
      ] },
    ],
    extras: [],
    packages: [
      { title: 'Core', packages: [
        { slug: 'open-api', repo: 'OpenApi', name: 'eugene-erg/open-api', summary: 'OpenAPI 3.0, 3.1 and 3.2 documents as PHP objects: built with automatic $refs, written as JSON or YAML, read back.' },
      ] },
      { title: 'Integrations', packages: [
        { slug: 'assert', guide: 'recipes', repo: 'assert-open-api', name: 'eugene-erg/assert-open-api', summary: 'Schemas from the validation rules of eugene-erg/assert, and rules from schemas.' },
      ] },
    ],
  },
  {
    slug: 'regex',
    name: 'Regular expression',
    tagline: 'Strings from PCRE patterns, and patterns as objects',
    repo: 'RegularExpression',
    guide: [
      { text: 'Guide', items: [
        { link: 'generating', text: 'Generating strings' },
        { link: 'matching', text: 'Matching and replacing' },
        { link: 'syntax-tree', text: 'The syntax tree' },
        { link: 'analysing', text: 'Analysing patterns' },
        { link: 'ecmascript', text: 'JavaScript and JSON Schema' },
        { link: 'transpiling', text: 'Python, Go and Rust' },
        { link: 'user-patterns', text: 'Patterns from users' },
      ] },
    ],
    extras: [{ link: 'playground', text: 'Playground' }],
    packages: [
      { title: 'Core', packages: [
        { slug: 'regular-expression', repo: 'RegularExpression', name: 'eugene-erg/regular-expression', summary: 'PCRE patterns as objects: strings that match them or miss them, matching with exceptions, the syntax tree.' },
      ] },
      { title: 'Tools', packages: [
        { slug: 'phpunit', guide: 'recipes', repo: 'regular-expression-phpunit', name: 'eugene-erg/regular-expression-phpunit', summary: 'PHPUnit assertions: two patterns match the same, proven; a validator accepts what a pattern does; no ReDoS.' },
        { slug: 'regex-grammar', guide: 'syntax-tree', repo: 'regex-grammar', name: 'eugene-erg/regex-grammar', summary: 'Recursive patterns as parsers: (?(DEFINE)…), (?&name) and (?R) become a grammar whose named groups are the nodes of a tree.' },
      ] },
      { title: 'Under the hood', packages: [
        { slug: 'peg-parser', guide: 'syntax-tree', repo: 'peg-parser', name: 'eugene-erg/peg-parser', summary: 'Parsing expression grammars with PCRE terminals: the parser that reads the patterns.' },
      ] },
    ],
  },
  {
    slug: 'telegram',
    name: 'Telegram Bot API client',
    tagline: 'A typed Telegram Bot API client for PHP',
    repo: 'TelegramBotApiClient',
    branch: 'master',
    guide: [
      { text: 'Guide', items: [
        { link: 'messages', text: 'Messages' },
        { link: 'updates', text: 'Receiving updates' },
        { link: 'chats', text: 'Chats and users' },
        { link: 'inline', text: 'Inline mode' },
        { link: 'mini-apps', text: 'Mini Apps' },
        { link: 'payments', text: 'Payments, stars and gifts' },
        { link: 'business', text: 'Business accounts' },
        { link: 'bot-settings', text: 'Bot settings' },
        { link: 'stickers', text: 'Sticker sets' },
      ] },
      { text: 'Running a bot', items: [
        { link: 'configuration', text: 'Configuration' },
        { link: 'errors', text: 'Errors' },
        { link: 'limits', text: 'Limits and broadcasting' },
        { link: 'testing', text: 'Testing your bot' },
        { link: 'model', text: 'Model and architecture' },
      ] },
    ],
    extras: [{ link: 'https://github.com/EugeneErg/TelegramBotApiClient/blob/master/examples/bot.php', text: 'Example bot' }],
    packages: [
      { title: 'Core', packages: [
        { slug: 'telegram-bot-api-client', repo: 'TelegramBotApiClient', branch: 'master', name: 'eugeneerg/telegram-bot-api-client', summary: 'A typed Telegram Bot API client with a domain model: the API rules live in the types.' },
      ] },
      { title: 'Framework integrations', packages: [
        { slug: 'telegram-bot-api-client-symfony', guide: 'recipes', repo: 'telegram-bot-api-client-symfony', name: 'eugeneerg/telegram-bot-api-client-symfony', summary: 'Symfony bundle: the bot as a service, updates as Symfony events, a webhook route and console commands.' },
        { slug: 'telegram-bot-api-client-laravel', guide: 'recipes', repo: 'telegram-bot-api-client-laravel', name: 'eugeneerg/telegram-bot-api-client-laravel', summary: 'Laravel integration: the bot as a service, updates as Laravel events, a webhook route and Artisan commands.' },
      ] },
    ],
  },
  {
    slug: 'auths',
    name: 'Auths',
    tagline: 'Sign-in for PHP 8.3+, without a framework',
    repo: 'auths',
    guide: [
      { text: 'Ways to sign in', items: [
        { link: 'codes', text: 'A code by email or SMS' },
        { link: 'oauth', text: 'OAuth and OpenID Connect' },
        { link: 'bots', text: 'A message to a bot' },
        { link: 'passwords', text: 'A password' },
      ] },
      { text: 'Around them', items: [
        { link: 'identities', text: 'Proofs and users' },
        { link: 'storage', text: 'Storage' },
        { link: 'privacy', text: 'Who has an account is a secret' },
      ] },
    ],
    extras: [],
    packages: [
      { title: 'Core', packages: [
        { slug: 'auths', repo: 'auths', name: 'eugene-erg/auths', summary: 'Proves that a person owns an address, by a code, OAuth or a messenger, and checks passwords; users and sessions stay yours.' },
      ] },
    ],
  },
  {
    slug: 'dialogs',
    name: 'Dialogs',
    tagline: 'Scripted dialogs in messengers, for PHP 8.3+',
    repo: 'dialogs',
    guide: [
      { text: 'A scenario', items: [
        { link: 'scenarios', text: 'Scenarios and steps' },
        { link: 'messages', text: 'Messages' },
        { link: 'time', text: 'Time and events' },
        { link: 'testing', text: 'Testing a scenario' },
        { link: 'versions', text: 'Changing a scenario' },
      ] },
      { text: 'Around it', items: [
        { link: 'routing', text: 'Where a message goes' },
        { link: 'channels', text: 'Channels and delivery' },
        { link: 'telegram', text: 'Telegram' },
        { link: 'storage', text: 'Storage' },
        { link: 'ai', text: 'A model that understands' },
        { link: 'privacy', text: 'Personal data' },
      ] },
    ],
    extras: [{ link: 'https://github.com/EugeneErg/dialogs/tree/main/examples/telegram-sign-in', text: 'Example bot' }],
    packages: [
      { title: 'Core', packages: [
        { slug: 'dialogs', repo: 'dialogs', name: 'eugene-erg/dialogs', summary: 'Scripted dialogs with people in messengers: a scenario is a class whose methods are answers, silence is one of them, no message is lost.' },
      ] },
      { title: 'Messengers', packages: [
        { slug: 'dialogs-telegram', guide: 'telegram', repo: 'dialogs-telegram', name: 'eugene-erg/dialogs-telegram', summary: 'Telegram for dialogs: sends their messages by a bot and reads its updates, with buttons, files, albums and topics of forums.' },
      ] },
    ],
  },
  {
    slug: 'preparer',
    name: 'Preparer',
    tagline: 'SQL queries as typed PHP objects, for PostgreSQL and MySQL',
    repo: 'Preparer',
    branch: 'master',
    guide: [
      { text: 'Queries', items: [
        { link: 'tables', text: 'Tables' },
        { link: 'selecting', text: 'Selecting' },
        { link: 'subqueries', text: 'Joins and subqueries' },
        { link: 'aggregates', text: 'Groups and windows' },
        { link: 'combining', text: 'Combining queries' },
        { link: 'writing', text: 'Changing rows' },
        { link: 'strings', text: 'Queries as strings' },
      ] },
      { text: 'Values', items: [
        { link: 'functions', text: 'Functions' },
        { link: 'values', text: 'JSON, arrays and other types' },
      ] },
      { text: 'The database', items: [
        { link: 'schema', text: 'The schema' },
        { link: 'routines', text: 'Functions, procedures, triggers' },
        { link: 'access', text: 'Users and rights' },
      ] },
      { text: 'In a program', items: [
        { link: 'running', text: 'Running' },
        { link: 'objects', text: 'Rows as objects' },
        { link: 'databases', text: 'Two databases' },
        { link: 'phpstan', text: 'PHPStan' },
      ] },
    ],
    extras: [],
    packages: [
      { title: 'Core', packages: [
        { slug: 'preparer', repo: 'Preparer', branch: 'master', name: 'eugeneerg/preparer', summary: 'A typed SQL query builder for PostgreSQL and MySQL: aliases, subqueries and correlation worked out by the compiler.' },
      ] },
      { title: 'Running', packages: [
        { slug: 'preparer-pdo', guide: 'running', repo: 'preparer-pdo', name: 'eugeneerg/preparer-pdo', summary: 'Runs the queries of Preparer on PDO: PostgreSQL and MySQL, nested transactions, cursors, typed rows.' },
        { slug: 'preparer-assert', guide: 'objects', repo: 'preparer-assert', branch: 'master', name: 'eugeneerg/preparer-assert', summary: 'Rows of a query as objects, built and checked by eugene-erg/assert.' },
      ] },
    ],
  },
  {
    slug: 'framework',
    name: 'Framework',
    tagline: 'A PHP framework assembled from independent libraries',
    repo: 'framework',
    guide: [
      { text: 'An application', items: [
        { link: 'modules', text: 'Modules' },
        { link: 'settings', text: 'Settings' },
        { link: 'check', text: 'The check' },
      ] },
      { text: 'Who asks', items: [
        { link: 'sync', text: 'Data for the front' },
        { link: 'files', text: 'Files' },
        { link: 'http', text: 'Addresses of your own' },
        { link: 'sign-in', text: 'Signing in' },
      ] },
      { text: 'Behind it', items: [
        { link: 'database', text: 'The database' },
        { link: 'jobs', text: 'The background' },
        { link: 'console', text: 'The console' },
      ] },
      { text: 'Around it', items: [
        { link: 'testing', text: 'Testing' },
        { link: 'deploying', text: 'On the server' },
        { link: 'promises', text: 'What is promised' },
      ] },
    ],
    extras: [{ link: 'https://github.com/EugeneErg/skeleton', text: 'The skeleton' }],
    packages: [
      { title: 'Core', packages: [
        { slug: 'framework', repo: 'framework', name: 'eugene-erg/framework', summary: 'A PHP framework assembled from these libraries: explicit modules, the whole wiring checked before the first request, ready modules for the database, sync, jobs and signing in.' },
      ] },
    ],
  },
];

// Libraries with no section on the site yet. The map (docs/map.md) shows them with a link to GitHub; one that
// gets a section moves to `products`. `core` marks a library that stands on its own, as the core of a product does;
// `early` one that has no release yet.
export const unlisted = [
  { repo: 'messageformat2-parser', name: 'eugene-erg/messageformat2-parser', summary: 'Unicode MessageFormat 2: messages into the data model, its errors, and messages back.' },
  { repo: 'sync', name: 'eugene-erg/sync', title: 'Sync', core: true, summary: 'The front chooses the data, gets only what changed and loses no action made offline: the server side, for any framework and storage.' },
  { repo: 'sync-centrifugo', name: 'eugene-erg/sync-centrifugo', summary: 'Sends the signals of eugene-erg/sync through Centrifugo: whoever looks at the data reads them again at once.' },
  { repo: 'sync-schema', name: 'eugene-erg/sync-schema', title: 'Sync schema', core: true, summary: 'What a sync server has, as one document: built, written, read, checked, and compared with the version a front was made for.' },
  { repo: 'assert-sync', name: 'eugene-erg/assert-sync', summary: 'Checks the arguments of eugene-erg/sync by the attributes of eugene-erg/assert, and tells their rules to the front.' },
  { repo: 'assert-console', name: 'eugene-erg/assert-console', summary: 'Console commands whose arguments are a class: typed and checked by eugene-erg/assert, every error at once.' },
  { repo: 'migrations', name: 'eugene-erg/migrations', title: 'Migrations', core: true, summary: 'Changes of a PostgreSQL or MySQL database, each done once; an interrupted one is told, not repeated blindly.' },
  { repo: 'jobs', name: 'eugene-erg/jobs', title: 'Jobs', core: true, summary: 'Background jobs kept beside your data: added in the same transaction, repeated when they fail, run by a schedule; the storage is a contract.' },
  { repo: 'uploads', name: 'eugene-erg/uploads', title: 'Uploads', core: true, summary: 'Files of the users by pieces, on after a break: a file is kept in the same transaction as your data, or forgotten; the storage is a contract.' },
  { repo: 'sessions', name: 'eugene-erg/sessions', title: 'Sessions', core: true, summary: 'Remembers who has signed in: a token in a cookie, a list of the sign-ins, the end of one or of all; the storage is a contract.' },
  { repo: 'router', name: 'eugene-erg/router', title: 'Router', core: true, summary: 'Routes for PSR-7 and PSR-15: nobody forgets to say who may open an address, and the order of the routes does not matter.' },
  { repo: 'planar-graph', name: 'eugene-erg/graphs', title: 'Planar graphs', core: true, summary: 'Draws a graph to be read: without crossings where possible, by layers or with few crossings where not; SVG or coordinates.' },
];

// Standards: what goes between programs, whoever writes them. They are not products: no packages, no comparison, only
// their pages, docs/standards/<slug>/, and the check that each is in the sidebar.
export const standards = [
  {
    slug: 'sync',
    name: 'Sync',
    pages: [
      { link: '', text: 'Overview' },
      { link: 'reading', text: 'Reading' },
      { link: 'commands', text: 'Commands' },
      { link: 'signals', text: 'Signals and files' },
      { link: 'schema', text: 'The schema' },
    ],
  },
];

// The package under several libraries, shown on the map as the foundation.
export const foundation = 'eugene-erg/peg-parser';

export const product = (slug) => products.find((p) => p.slug === slug);
export const packagesOf = (p) => p.packages.flatMap((group) => group.packages);
// the pages of docs/ of a package, `slug` the name of the page in packages/
export const referenceOf = (pkg) => (pkg.reference ?? []).map(({ page, text }) => ({ page, text, slug: `${pkg.slug}-${page}` }));
