<?php

declare(strict_types=1);

/**
 * Translates the site into the languages of i18n/languages.json with the ICU i18n translator itself, as a
 * demonstration of it. The provider is, the first that is set up:
 *
 * - Azure AI Translator: AZURE_TRANSLATOR_KEY (and AZURE_TRANSLATOR_REGION for a regional resource);
 * - a language model behind an OpenAI-compatible API: LLM_API_KEY, with LLM_BASE_URL and LLM_MODELS — by default
 *   the free models of OpenRouter (50 requests a day without paid credits), each tried in turn when one is busy
 *   or gone. What the workflow "Add a language" uses, as the free Google endpoint refuses GitHub's runners;
 * - the free Google endpoint.
 *
 *
 * - every page (docs/index.md, docs/{product}/*.md, docs/{product}/packages/*.md made by `npm run readmes`) has a
 *   PO catalog per language, i18n/{locale}/…/{page}.po: the memory of its translations, and where a person
 *   corrects them;
 * - the page in a language, docs/{locale}/…, is the English page with its texts translated, written anew from
 *   the catalog every time (not kept in git);
 * - the words of the theme (menus, the notice of a machine translation) the same: their catalog is
 *   i18n/{locale}/theme.xlf — XLIFF, as they are keyed and grouped, which a PO file cannot be — and
 *   docs/.vitepress/locales/{locale}.json is written from it every time over locales/en.json, which `npm run words`
 *   makes from scripts/products.mjs. A JSON file cannot say a text is a machine's: read back as the catalog, it
 *   would make every machine translation a person's.
 *
 * A text a provider translated is fuzzy in the catalog, and its page says it is a machine translation; removing the
 * mark in Poedit, or on GitHub, makes the text a person's: it is never translated again.
 *
 * `--offline` translates nothing: a text the catalogs do not have stays in English. The build of the site uses
 * it: the catalogs in git are the translations, made once — by this script where Google answers, or by the
 * workflow "Add a language" with a free language model — and committed.
 *
 * `--language=de` adds a language to i18n/languages.json, if it is not there, and translates the site into it
 * alone. A language no provider translates into is refused, and nothing is written.
 */

use Doctrine\DBAL\DriverManager;
use EugeneErg\AzureIcuI18nTranslator\AzureTranslator;
use EugeneErg\AzureIcuI18nTranslator\Client\AzureClient;
use EugeneErg\DbalIcuI18nTranslator\DbalStorage;
use EugeneErg\GoogleInformalIcuI18nTranslator\Client\Client;
use EugeneErg\GoogleInformalIcuI18nTranslator\Client\PsrClient;
use EugeneErg\GoogleInformalIcuI18nTranslator\GoogleInformalTranslator;
use EugeneErg\HttpProviderIcuI18nTranslator\Http\HttpJsonClient;
use EugeneErg\ICUMessageFormatParser\Parser;
use EugeneErg\IcuI18nTranslator\DataTransferObjects\SourceText;
use EugeneErg\IcuI18nTranslator\DataTransferObjects\TranslationRequest;
use EugeneErg\IcuI18nTranslator\DataTransferObjects\TranslationResult;
use EugeneErg\IcuI18nTranslator\TranslatorInterface;
use EugeneErg\IcuI18nTranslator\ValueObjects\Translated;
use EugeneErg\JsonFormatterIcuI18nTranslator\JsonFormatter;
use EugeneErg\LlmIcuI18nTranslator\Completion\PromptedJson;
use EugeneErg\LlmIcuI18nTranslator\Http\HttpJsonClient as LlmHttpClient;
use EugeneErg\LlmIcuI18nTranslator\Http\RetryPolicy;
use EugeneErg\LlmIcuI18nTranslator\LlmTranslator;
use EugeneErg\LlmIcuI18nTranslator\Transport\OpenAiCompatible;
use EugeneErg\MarkdownFormatterIcuI18nTranslator\MarkdownFormatter;
use EugeneErg\PoFormatterIcuI18nTranslator\PoFormatter;
use EugeneErg\SyncIcuI18nTranslator\CatalogSync;
use EugeneErg\SyncIcuI18nTranslator\DerivedFile;
use EugeneErg\SyncIcuI18nTranslator\FilePattern;
use EugeneErg\SyncIcuI18nTranslator\SyncAction;
use EugeneErg\XliffFormatterIcuI18nTranslator\XliffFormatter;
use Symfony\Component\Cache\Adapter\ArrayAdapter;
use Symfony\Component\Cache\Psr16Cache;
use Nyholm\Psr7\Factory\Psr17Factory;
use Symfony\Component\HttpClient\Psr18Client;

require __DIR__ . '/../vendor/autoload.php';

$root = dirname(__DIR__);
/** @var list<string> $languages */
$languages = json_decode((string) file_get_contents($root . '/i18n/languages.json'), true, flags: JSON_THROW_ON_ERROR);

// the memory of one run: the catalogs are the memory that stays
$connection = DriverManager::getConnection(['driver' => 'pdo_sqlite', 'memory' => true]);
$storage = new DbalStorage($connection);
$storage->schema()->install($connection);

$offline = in_array('--offline', $argv, true);
$only = null;

foreach ($argv as $argument) {
    if (str_starts_with($argument, '--language=')) {
        $only = substr($argument, strlen('--language='));

        // a code as the site's locales are named: de, pt-BR, zh-CN
        if (preg_match('/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/', $only) !== 1 || $only === 'en') {
            fwrite(STDERR, "Not a language code: {$only}\n");
            exit(2);
        }
    }
}

$http = new Psr18Client();
$key = (string) getenv('AZURE_TRANSLATOR_KEY');
$region = (string) getenv('AZURE_TRANSLATOR_REGION');
$factory = new Psr17Factory();
$llmKey = (string) getenv('LLM_API_KEY');
$llmUrl = (string) getenv('LLM_BASE_URL');
// free models of OpenRouter, the first that answers; they come and go, so the list is a setting
$llmModels = array_values(array_filter(array_map(trim(...), explode(',', (string) getenv('LLM_MODELS')))));
$llmModels = $llmModels !== [] ? $llmModels : [
    'google/gemma-4-31b-it:free',
    'nvidia/nemotron-3.5-super-vl:free',
    'google/gemma-4-26b-a4b-it:free',
];
$openRouter = $llmUrl === '' || str_contains($llmUrl, 'openrouter.ai');
// a language model of the list, the first that answers (OpenRouter tries the next one when one is down or busy)
$llm = static fn (array $models, float $temperature): LlmTranslator => new LlmTranslator(
    // the JSON schema in the prompt: free models do not all take a schema of the answer
    new PromptedJson(new OpenAiCompatible(
        // the free tier answers 20 requests a minute: a refused one waits for the time it is given
        new LlmHttpClient($http, $factory, $factory, new RetryPolicy(maxAttempts: 6, maxDelaySeconds: 60.0)),
        $llmUrl === '' ? 'https://openrouter.ai/api/v1' : $llmUrl,
        $models[0],
        $llmKey,
        ['temperature' => $temperature]
            + ($openRouter && count($models) > 1 ? ['models' => $models] : [])
            // no reasoning: a translation needs none, and a model that reasons by default (Nemotron) spent the
            // token limit on it and answered nothing — "cut off by the token limit" for "a seeded {{0}}, or {{1}}".
            // None of the models above makes reasoning mandatory, so OpenRouter takes "none" for each.
            + ($openRouter ? ['reasoning' => ['effort' => 'none']] : []),
    )),
    instructions: 'The texts are the documentation of a PHP library. Keep code, class, function, package and '
        . 'file names, commands and the names ICU, PHP, Composer, GitHub as they are.',
    // fewer, larger requests: the free tier counts requests a day, not tokens
    maxBatchTexts: 100,
    maxBatchCharacters: 12000,
);

$provider = match (true) {
    $key !== '' => new AzureTranslator(new AzureClient(new HttpJsonClient($http, $factory, $factory), $key, $region === '' ? null : $region)),
    $llmKey !== '' => $llm($llmModels, 0.0),
    default => new GoogleInformalTranslator(
        client: new Client(new PsrClient($http, $http, $http), 'https://translate.googleapis.com'),
        parser: new Parser(),
        cache: new Psr16Cache(new ArrayAdapter()),
    ),
};

if ($only !== null && $offline) {
    fwrite(STDERR, "--language translates: it cannot be --offline\n");
    exit(2);
}

if ($only !== null && !$provider->canTranslate(str_replace('-', '_', $only), 'en')) {
    fwrite(STDERR, "No provider translates into {$only}\n");
    exit(3);
}

$markdown = new MarkdownFormatter(
    frontmatter: ['hero.text', 'hero.tagline', 'hero.actions.*.text', 'features.*.title', 'features.*.details'],
    links: ['hero.actions.*.link'],
    anchors: true,
    // a link to a page of the site leads to the page in the language; a file of public/, such as a picture, is one for all
    // (the translator names a locale as ICU does, zh_CN, and the directories of the site are named zh-CN)
    link: static fn (string $url, string $locale): string => preg_match('{^/(?!/)(?![^?#]*\.(?!html\b|md\b)\w+(?:[?#]|$))}', $url) === 1 ? '/' . str_replace('_', '-', $locale) . $url : $url,
    machine: 'machineTranslated',
);

// offline, a text without translation is given back as it is: its page shows it in English until a run with a
// provider translates it into the catalogs
$asIs = new class implements TranslatorInterface {
    public function translate(TranslationRequest $request): TranslationResult
    {
        return new TranslationResult(array_map(static fn (SourceText $text): Translated => new Translated($text->pattern, 'en'), $request->texts));
    }

    public function canTranslate(string $toLocale, string|null $fromLocale = null): bool
    {
        return true;
    }
};

$translator = $storage->translator(
    providers: match (true) {
        $offline => [$asIs],
        // a text the model does not give back whole (a placeholder lost) is asked again of the next model, not as
        // sure of itself: at temperature 0 the same model fails the same text every night, and the run with it
        $llmKey !== '' => [$provider, $llm([...array_slice($llmModels, 1), $llmModels[0]], 0.7)],
        default => [$provider],
    },
    formatters: ['markdown' => $markdown, 'po' => new PoFormatter(), 'json' => new JsonFormatter(), 'xliff' => new XliffFormatter()],
);

// a page: its catalog in every language, and the page in the language written over it
$pages = static fn (string $source, string $name): FilePattern => new FilePattern(
    'i18n/{locale}/' . $name . '.po',
    'po',
    $name,
    $source,
    [new DerivedFile('docs/{locale}/' . $name . '.md', 'markdown', overSource: true)],
    sourceFormat: 'markdown',
);

// the folders of the products: those with the pages every product has (STRUCTURE.md); the folders of the
// languages hold products, not pages
$products = array_map(
    static fn (string $why): string => basename(dirname($why)),
    glob($root . '/docs/*/why.md') ?: [],
);

if (!is_file($root . '/docs/.vitepress/locales/en.json') || $products === []) {
    fwrite(STDERR, "Run `npm run readmes && npm run words` first: the pages of the packages and the words of the theme\n");
    exit(2);
}

$sync = new CatalogSync($translator, $root . '/', [
    $pages('docs/index.md', 'index'),
    $pages('docs/map.md', 'map'),
    ...array_merge(...array_map(static fn (string $product): array => [
        $pages("docs/{$product}/{page}.md", "{$product}/{page}"),
        $pages("docs/{$product}/packages/{page}.md", "{$product}/packages/{page}"),
    ], $products)),
    ...array_map(
        static fn (string $index): FilePattern => $pages('docs/standards/' . basename(dirname($index)) . '/{page}.md', 'standards/' . basename(dirname($index)) . '/{page}'),
        glob($root . '/docs/standards/*/index.md') ?: [],
    ),
    new FilePattern(
        'i18n/{locale}/theme.xlf',
        'xliff',
        'theme',
        'docs/.vitepress/locales/en.json',
        [new DerivedFile('docs/.vitepress/locales/{locale}.json', 'json', overSource: true)],
        sourceFormat: 'json',
    ),
]);

foreach ($sync->sync('en', $only === null ? $languages : [$only])->files as $file) {
    if ($file->action !== SyncAction::Unchanged) {
        printf("%-8s %s\n", strtolower($file->action->name), substr($file->path, strlen($root) + 1));
    }

    // left out of the page, as if not translated yet: the page shows it in English, the next run asks again
    foreach ($file->unwritten as $message) {
        fprintf(STDERR, "not written %s: %s — %s\n", substr($file->path, strlen($root) + 1), $message->key(), $message->reason->getMessage());
    }
}

// the language is the site's once its catalogs are written
if ($only !== null && !in_array($only, $languages, true)) {
    $languages[] = $only;
    file_put_contents($root . '/i18n/languages.json', json_encode($languages, JSON_THROW_ON_ERROR) . "\n");
    // the pages of the language are written from its catalogs by every build, not kept in git (nor the words of
    // its theme: locales/*.json but en.json are ignored already)
    file_put_contents($root . '/.gitignore', "docs/{$only}/\n", FILE_APPEND);
}
