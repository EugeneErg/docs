# Overview

The ICU i18n translator is a PHP library for applications written in one language and translated by machine — by
language models, translation services, or both — with people checking and correcting where it matters.

## How it works

A message is ICU MessageFormat:

```
{count, plural, one {# item} other {# items}}
```

1. **The message is split into variants.** The translator parses it and takes every plain sentence it can show:
   `{count} item`, `{count} items`. Selectors (`plural`, `select`, `selectordinal`) are never sent to a provider.
2. **Each language gets its own forms.** Russian has `one`, `few`, `many` and `other`; Japanese only `other`. The
   translator lays the message out for the target language, so every form gets its own text. A form the message
   has not is translated with a number of it: for Russian `few` the provider gets "2 items", not "{count} items",
   and declines it as Russian declines 2; the 2 in the answer becomes the plural's number again. An answer that
   lost the number is not taken: the form keeps the text of `other`. English "One item" is for 1 alone, while Russian
   `one` is 21 and 31 too: there it is translated from "21 items".
3. **Providers translate, the translator checks.** Arguments go to providers as numbered placeholders that must come
   back, once each. A provider of whole messages (a language model) may translate the message at once instead; its
   answer is stored only if it has the same arguments, selectors and the plural forms of the language. Whatever a
   provider gets wrong goes to the next one.
4. **Everything is stored.** A text is translated once per language and reused by every message and file that has it.
   Who made each translation is kept: a provider's translation is a machine one until a person approves it.
5. **The message is assembled back** in its shortest form and formatted — or written into a file.

## The pieces

| You need | Package |
|---|---|
| The translator itself | [`icu-i18n-translator`](/icu-i18n/packages/translator) |
| Storage | [Doctrine DBAL](/icu-i18n/packages/dbal), [Laravel](/icu-i18n/laravel), or your own repositories (seven small interfaces) |
| Providers | [language models](/icu-i18n/packages/llm), [Claude](/icu-i18n/packages/claude), [DeepL](/icu-i18n/packages/deepl), [Google Cloud](/icu-i18n/packages/google-cloud), [Azure](/icu-i18n/packages/azure), [Amazon](/icu-i18n/packages/amazon), [LibreTranslate](/icu-i18n/packages/libretranslate), or your own `TranslatorInterface` — see [Translation providers](/icu-i18n/providers) |
| A framework | [Laravel](/icu-i18n/laravel), [Symfony, CodeIgniter, Yii](/icu-i18n/frameworks), [WordPress](/icu-i18n/wordpress) |
| Words of your own | the [glossary](/icu-i18n/glossary): names that stay, terms |
| Translation files kept in step | [`sync`](/icu-i18n/packages/sync): any layout, any format |
| File formats | [JSON](/icu-i18n/packages/json), [PHP arrays](/icu-i18n/packages/php-array), [YAML](/icu-i18n/packages/yaml), [PO](/icu-i18n/packages/po), [XLIFF](/icu-i18n/packages/xliff), [String Catalogs](/icu-i18n/packages/xcstrings), [Android](/icu-i18n/packages/android) — see [Choosing a format](/icu-i18n/formats) |
| Documentation in other languages | [Markdown](/icu-i18n/packages/markdown): the page is translated text by text, its code and markup stay; this site is made with it |
| Validation errors in the language of the user | [the bridge to Assert](/icu-i18n/packages/assert) |
| Another message syntax | [Laravel `:name` and `a\|b`](/icu-i18n/packages/laravel-syntax) |

## The parsers, on their own

The translator reads messages with parsers that know nothing about translation. Use them alone to check or rewrite
messages in your own tool:

- [`icu-message-format-parser`](/icu-i18n/packages/icu-message-format-parser): an ICU message as a tree, its variants
  as plain sentences, and the message put back together.
- [`printf-format-parser`](/icu-i18n/packages/printf-format-parser): the printf formats of C, Java and Objective-C, and
  the same format in ICU.
- [`peg-parser`](/icu-i18n/packages/peg-parser): what both are built on. Describe a grammar of your own and get a tree,
  or an error with its line and column.
- [`string-parser`](/icu-i18n/packages/string-parser) came before `peg-parser`; take the newer one for new code.

Every package has its own repository, version and readme; the [package pages](/icu-i18n/packages/) of this site are those
readmes. The reference of the core has pages of its own beside its readme, from [files](/icu-i18n/packages/translator-files)
to [exceptions](/icu-i18n/packages/translator-exceptions).
