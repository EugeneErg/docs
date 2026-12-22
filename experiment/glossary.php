<?php

declare(strict_types=1);

// Temporary, not to be merged: what a live model makes of plural forms and of the glossary.

use EugeneErg\IcuI18nTranslator\DataTransferObjects\TranslationRequest;
use EugeneErg\IcuI18nTranslator\DataTransferObjects\TranslationResult;
use EugeneErg\IcuI18nTranslator\Glossary;
use EugeneErg\IcuI18nTranslator\Testing\InMemoryGroupRepository;
use EugeneErg\IcuI18nTranslator\Testing\InMemoryGroupTranslateRepository;
use EugeneErg\IcuI18nTranslator\Testing\InMemoryPathRepository;
use EugeneErg\IcuI18nTranslator\Testing\InMemoryStore;
use EugeneErg\IcuI18nTranslator\Testing\InMemoryTranslateRepository;
use EugeneErg\IcuI18nTranslator\Translator;
use EugeneErg\IcuI18nTranslator\TranslatorInterface;
use EugeneErg\ICUMessageFormatParser\Parser;
use EugeneErg\JsonFormatterIcuI18nTranslator\JsonFormatter;
use EugeneErg\LlmIcuI18nTranslator\Completion\JsonSchema;
use EugeneErg\LlmIcuI18nTranslator\Completion\Prompt;
use EugeneErg\LlmIcuI18nTranslator\Completion\PromptedJson;
use EugeneErg\LlmIcuI18nTranslator\Completion\StructuredCompletionInterface;
use EugeneErg\LlmIcuI18nTranslator\Http\HttpJsonClient;
use EugeneErg\LlmIcuI18nTranslator\Http\RetryPolicy;
use EugeneErg\LlmIcuI18nTranslator\LlmTranslator;
use EugeneErg\LlmIcuI18nTranslator\Transport\OpenAiCompatible;
use Nyholm\Psr7\Factory\Psr17Factory;
use Symfony\Component\HttpClient\HttpClient;
use Symfony\Component\HttpClient\Psr18Client;

require __DIR__ . '/vendor/autoload.php';

/** Every answer of the model as it came. */
final class Logged implements StructuredCompletionInterface
{
    public int $asked = 0;

    public function __construct(private readonly StructuredCompletionInterface $model)
    {
    }

    public function completeJson(Prompt $prompt, JsonSchema $schema): array
    {
        ++$this->asked;
        $answer = $this->model->completeJson($prompt, $schema);
        echo '  ← ', json_encode($answer, JSON_UNESCAPED_UNICODE), "\n";

        return $answer;
    }
}

/** The same model as a provider of texts only, as DeepL is: it never sees a whole message. */
final readonly class TextsOnly implements TranslatorInterface
{
    public function __construct(private TranslatorInterface $provider)
    {
    }

    public function canTranslate(string $toLocale, ?string $fromLocale = null): bool
    {
        return $this->provider->canTranslate($toLocale, $fromLocale);
    }

    public function translate(TranslationRequest $request): TranslationResult
    {
        return $this->provider->translate($request);
    }
}

$models = array_values(array_filter(preg_split('/[\s,]+/', (string) getenv('LLM_MODELS')))) ?: ['google/gemma-4-31b-it:free', 'nvidia/nemotron-3.5-super-vl:free', 'google/gemma-4-26b-a4b-it:free'];
$factory = new Psr17Factory();
$model = new Logged(new PromptedJson(new OpenAiCompatible(
    new HttpJsonClient(new Psr18Client(HttpClient::create(['timeout' => 180]), $factory, $factory), $factory, $factory, new RetryPolicy(maxAttempts: 6, maxDelaySeconds: 60.0)),
    'https://openrouter.ai/api/v1',
    $models[0],
    (string) getenv('LLM_API_KEY'),
    ['temperature' => 0.0, 'models' => $models, 'reasoning' => ['effort' => 'none']],
)));
$llm = new LlmTranslator($model);

$file = json_encode([
    'guests' => '{count, plural, one {Your friend is coming} other {# friends are coming}}',
    'comment' => '{count, plural, one {A new comment was added} other {# new comments were added}}',
    'days' => '{count, plural, one {Tomorrow is the last day} other {# days left}}',
    'step' => 'You are at the checkout of Night Owl',
    'without' => 'Leave without checkout',
    'cart' => 'Your cart is empty. Fill the cart in Blue Door',
    'thanks' => 'Night Owl thanks you for the cart',
], JSON_THROW_ON_ERROR);
$glossary = new Glossary(['Night Owl', 'Blue Door'], ['checkout' => ['ru' => 'касса', 'pl' => 'kasa'], 'cart' => ['ru' => 'тележка', 'pl' => 'wózek']]);

foreach ([
    ['whole messages, glossary', 'ru', $llm, $glossary],
    ['whole messages, no glossary', 'ru', $llm, new Glossary()],
    ['texts only, glossary', 'ru', new TextsOnly($llm), $glossary],
    ['whole messages, glossary', 'pl', $llm, $glossary],
] as [$title, $locale, $provider, $words]) {
    echo "\n===== {$title}: {$locale}\n";
    $before = $model->asked;

    try {
        $store = new InMemoryStore();
        $groups = new InMemoryGroupRepository($store);
        $translates = new InMemoryTranslateRepository($store);
        $paths = new InMemoryPathRepository($store);
        $translator = new Translator($groups, $groups, $translates, $translates, new InMemoryGroupTranslateRepository($store), $paths, $paths, new Parser(), [$provider], ['json' => new JsonFormatter()], glossary: $words);
        $translator->addFile('json', 'shop', $file, 'en');
        $result = json_decode($translator->getFile('json', 'shop', $locale), true, 512, JSON_THROW_ON_ERROR);

        foreach ($result as $key => $message) {
            echo "{$key}: {$message}\n";

            foreach (str_contains($message, 'plural') ? [0, 1, 2, 5, 21, 22] : [] as $count) {
                echo "    {$count}: ", MessageFormatter::formatMessage($locale, $message, ['count' => $count]), "\n";
            }
        }
    } catch (Throwable $exception) {
        echo $exception::class, ': ', $exception->getMessage(), "\n";
        echo $exception instanceof EugeneErg\IcuI18nTranslator\Exceptions\UnwritableMessagesException ? $exception->content . "\n" : '';
    }

    echo 'requests: ', $model->asked - $before, "\n";
}
