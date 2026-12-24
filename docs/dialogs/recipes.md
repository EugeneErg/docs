# Recipes

## A survey

One step for all the questions; the answers travel in it.

```php
#[Step('survey.question')]
final readonly class AskQuestion implements StepInterface
{
    private const array QUESTIONS = ['What did you like?', 'What did you not?', 'Anything else?'];

    /** @param list<string> $answers */
    public function __construct(public array $answers = [])
    {
    }

    public function isLast(): bool
    {
        return count($this->answers) === count(self::QUESTIONS) - 1;
    }

    public function message(): Message
    {
        return Message::text(self::QUESTIONS[count($this->answers)]);
    }
}
```

```php
public function answer(AskQuestion $step, string $text): AskQuestion|Surveyed
{
    $answers = [...$step->answers, $text];

    return $step->isLast() ? new Surveyed($answers) : new AskQuestion($answers);
}

public function changed(AskQuestion $step, Stale $stale): AskQuestion|Repeat
{
    return $stale->step instanceof AskQuestion ? $stale->step : new Repeat();
}
```

A reply to the second question starts again from the second, with the first answer kept. More: [Scenarios and steps](./scenarios).

## Yes or no

```php
#[Step('payment.consent')]
#[ExactAnswer]
final readonly class AskConsent implements StepInterface
{
    public function __construct(public int $order, public int $sum)
    {
    }

    public function message(): Message
    {
        return Message::text("Pay {$this->sum} €?")->choices(...Consent::cases());
    }
}
```

"Well, ok" is no consent, the question is asked again. More: [A consent](./scenarios#a-consent).

## Answers from a database

```php
public function start(MenuStart $start): AskPizza
{
    return new AskPizza($this->menu->today()); // list<Pizza>, with #[Items(Pizza::class)] in the step
}

public function pizza(AskPizza $step, Choice $choice): AskSize
{
    return new AskSize((int) $choice->value);
}
```

What the question needs is put into the step: `message()` does not go to the database. More: [Answers to choose from](./messages#answers-to-choose-from).

## Photos, as many as there are

```php
public function photos(AskPhotos $step, Files $files): AskPhotos
{
    return new AskPhotos([...$step->photos, $files->files[0]->id]);
}

public function done(AskPhotos $step, Done $done): Claimed // Done is an enum with one button
{
    return new Claimed($step->photos);
}
```

An album comes here photo by photo, and none is lost. More: [Telegram](./telegram#what-a-person-sends).

## Ask a user in all their messengers

"Your Telegram will be detached in 7 days. Is it not you?" goes everywhere, and one answer is enough. The answer is decided by a row of yours, in the same transaction:

```php
public function answer(AskDetach $step, Answer $answer): Decided
{
    // UPDATE … SET decision = ? WHERE id = ? AND decision IS NULL, then read it: the first one wins
    return new Decided($step->id, $this->detachments->decide($step->id, $answer));
}

public function elsewhere(AskDetach $step, Decided $decided): Decided
{
    return $decided;
}
```

```php
if ($outcome->result instanceof Decided) {
    foreach ($detachment->dialogs as $dialogId) {
        $engine->signal($dialogId, $outcome->result);
    }
}
```

Do it after `receive()`, not in a listener: a listener holds the lock of one chat, and two answers at once would wait for each other. The whole scenario is [in the tests of the library](https://github.com/EugeneErg/dialogs/tree/main/tests/Support/Detach). More: [Events](./time#events).

## Sign in on a site by a bot

The bot asks "Is it you?" and the site lets the person in. [Auths](/auths/bots) checks who has answered, Dialogs leads the talk, and one class knows both: [the example](https://github.com/EugeneErg/dialogs/tree/main/examples/telegram-sign-in). More: [Where a message goes](./routing).
