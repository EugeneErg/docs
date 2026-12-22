<?php
// Temporary: the same ambiguous interface texts translated with their keys and without them.
declare(strict_types=1);
require $argv[1] . '/vendor/autoload.php';

use EugeneErg\IcuI18nTranslator\DataTransferObjects\SourceMessage;
use EugeneErg\LlmIcuI18nTranslator\Completion\PromptedJson;
use EugeneErg\LlmIcuI18nTranslator\Http\HttpJsonClient;
use EugeneErg\LlmIcuI18nTranslator\Http\RetryPolicy;
use EugeneErg\LlmIcuI18nTranslator\LlmTranslator;
use EugeneErg\LlmIcuI18nTranslator\Transport\OpenAiCompatible;
use Nyholm\Psr7\Factory\Psr17Factory;
use Symfony\Component\HttpClient\Psr18Client;

$texts = [
    'ticket.status.open' => 'Open', 'toolbar.archive' => 'Archive', 'nav.home' => 'Home', 'address.type.home' => 'Home address',
    'seat.class.first' => 'First', 'pagination.last' => 'Last', 'form.name.last' => 'Last name', 'order.actions.ship' => 'Ship',
    'invoice.state.void' => 'Void', 'mail.actions.forward' => 'Forward', 'player.position.forward' => 'Forward ', 'card.actions.charge' => 'Charge',
    'battery.state.charged' => 'Charged', 'theme.light' => 'Light', 'parcel.weight.light' => 'Light ', 'calendar.view.month' => 'Month',
    'date.months.short.may' => 'May', 'filter.clear' => 'Clear', 'weather.clear' => 'Clear ', 'account.balance' => 'Balance',
    'ticket.priority.minor' => 'Minor', 'music.scale.minor' => 'Minor ', 'editor.actions.table' => 'Table', 'restaurant.booking.table' => 'Table ',
    'post.actions.share' => 'Share', 'portfolio.share' => 'Share ', 'job.state.running' => 'Running', 'sport.running' => 'Running ',
    'game.match.draw' => 'Draw', 'editor.tools.draw' => 'Draw ', 'crop.actions.crop' => 'Crop', 'user.state.present' => 'Present',
    'file.actions.duplicate' => 'Duplicate', 'exam.result.pass' => 'Pass', 'ski.ticket.pass' => 'Pass ', 'product.state.back_ordered' => 'Back-ordered',
    'wizard.back' => 'Back', 'body.part.back' => 'Back ', 'subscription.state.past_due' => 'Past due', 'poll.actions.vote' => 'Vote',
];
$http = new Psr18Client();
$factory = new Psr17Factory();

foreach (['google/gemma-4-31b-it:free', 'nvidia/nemotron-3.5-super-vl:free'] as $model) {
    $llm = new LlmTranslator(new PromptedJson(new OpenAiCompatible(
        new HttpJsonClient($http, $factory, $factory, new RetryPolicy(maxAttempts: 6, maxDelaySeconds: 60.0)),
        'https://openrouter.ai/api/v1', $model, (string) getenv('LLM_API_KEY'), ['temperature' => 0.0, 'reasoning' => ['effort' => 'none']],
    )), maxBatchTexts: 100, maxBatchCharacters: 12000);

    foreach (['ru', 'de'] as $locale) {
        $answers = [];

        foreach ([false, true] as $keys) {
            $messages = [];

            foreach ($texts as $key => $text) {
                $messages['m' . (count($messages) + 1)] = new SourceMessage(trim($text), keys: $keys ? [$key] : []);
            }

            try {
                $answers[] = array_values(array_replace(array_fill_keys(array_keys($messages), '-'), $llm->translateMessages($messages, 'en', $locale)));
            } catch (Throwable $exception) {
                echo "FAILED {$model} {$locale}: ", $exception->getMessage(), "\n";
                $answers[] = array_fill(0, count($texts), '!');
            }
        }

        echo "RESULT == {$model} {$locale}\n";

        foreach (array_keys($texts) as $i => $key) {
            echo 'RESULT ', $answers[0][$i] === $answers[1][$i] ? '  ' : '* ', $key, ' | ', trim($texts[$key]), ' | ', $answers[0][$i], ' | ', $answers[1][$i], "\n";
        }
    }
}
