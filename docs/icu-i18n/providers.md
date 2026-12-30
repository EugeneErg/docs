# Translation providers

A provider translates; the translator decides what to ask and checks the answers. Providers are tried in order:
what one cannot translate, or translates wrong, goes to the next.

| Provider | Package | Translates | Notes |
|---|---|---|---|
| Any language model | [llm](/icu-i18n/packages/llm) | whole messages and texts | OpenAI-compatible servers (OpenAI, OpenRouter, DeepSeek, Mistral, Ollama, LM Studio, vLLM), command-line tools |
| Claude | [claude](/icu-i18n/packages/claude) | whole messages and texts | the Anthropic API, or the `claude` command-line tool with its own sign-in |
| DeepL | [deepl](/icu-i18n/packages/deepl) | texts | the context of a message steers the translation; formality; a glossary of your account |
| Google Cloud Translation | [google-cloud](/icu-i18n/packages/google-cloud) | texts | Basic with an API key; Advanced with a service account: glossaries, Google's language model |
| Azure AI Translator | [azure](/icu-i18n/packages/azure) | texts | regional resources, custom domains, containers, Custom Translator models |
| Amazon Translate | [amazon](/icu-i18n/packages/amazon) | texts | formality, custom terminologies; signed without the AWS SDK |
| LibreTranslate | [libretranslate](/icu-i18n/packages/libretranslate) | texts | open source, on your own server: texts never leave it |
| Google Translate | [google-informal](/icu-i18n/packages/google-informal) | texts | free, no key; no SLA — for development and drafts |
| Your own | `TranslatorInterface` (core) | texts | two methods: say which languages it can, and translate a list of texts — see [writing one](/icu-i18n/packages/translator-providers#writing-one); over HTTP, [http-provider](/icu-i18n/packages/http-provider) gives what the providers above share — retries, errors, markup placeholders, batches, a cached language list |

## Texts and whole messages

A **text provider** (`TranslatorInterface`) gets one sentence at a time, with arguments as numbered
placeholders: `Hello, {0}!`. It never sees ICU, so it cannot break it; it may translate each form of a plural
separately, without the others.

A **message provider** (`MessageTranslatorInterface`, language models) gets the whole ICU message with its context
and note, and answers with ICU in the forms of the target language. It sees the sentence as a whole — better
grammar, consistent forms — and the translator checks the answer the way it checks an import: the same
arguments and selectors, the plural forms of the language, the same markup, the names of your glossary. A message no provider of messages
translated goes to the text providers, variant by variant.

## Your words

Names that no translation changes are kept with every provider, terms with those that can follow them: see
[Glossary](/icu-i18n/glossary).

## Order

Put the provider you trust first. A typical setup: a language model for whole messages, DeepL (or another
machine translation service) behind it for what the model could not do. Only DeepL takes the context of a message;
the others translate the text alone. Every translation a provider made is stored as a machine one: see
[Machine translations and review](/icu-i18n/review).

## When a provider fails

A wrong key, a quota that has run out, a service that is down: the texts go to the next provider, and the translation
does not stop. The next one hides the failure of the one before it, so each is told to the log as a warning with the
provider and the reason. On Laravel, Symfony, Yii and CodeIgniter it is the log of the application, on WordPress the
output of the command. In code, give the translator a PSR-3 logger:

```php
$translator = new Translator(
    // …
    logger: $logger,
);
```
