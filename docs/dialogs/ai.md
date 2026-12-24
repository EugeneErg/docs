# A model that understands

The person writes "the bigger one, please". A model turns it into an answer of your list, and the scenario goes on as if the button was pressed.

```php
final readonly class Model implements InterpreterInterface
{
    public function understand(Question $question, string $text): ?string
    {
        $answer = $this->client->ask(
            system: 'A person was asked a question. Write what they mean as an exact answer, or null.',
            input: ['question' => $question->text, 'answers' => $question->labels, 'said' => $text],
            schema: $question->schema,
        );

        return is_string($answer) ? $answer : null;
    }
}

new Engine($scenarios, $storage, $clock, $router, interpreter: new Model($client));
```

There is no client of a model in the package, only the interface.

## What it cannot do

- **Invent an answer.** What it returns is read as a text of the person: "40 cm", "500", "2026-12-31". What does not suit the question is not taken, whatever the person has told the model.
- **Choose the next step.** The scenario does.
- **Consent.** It never sees a step with [`#[ExactAnswer]`](./scenarios#a-consent) or [`#[Sensitive]`](./privacy#secrets).

## How it goes

1. A usual reading first. A press, a label, a number need no model.
2. If nothing has suited, the model is asked outside the transaction: while it thinks, the chat is free.
3. The message is handled again with the guess. If another question was asked in the meantime, the guess is thrown away.
4. The model has not understood, or has failed: the question goes the usual way, to `Unclear` or a repeat. The exception is in `Outcome::$exception`.

`Turn::$understood` tells a scenario that the answer is a guess: an important step may ask again, "40 cm, right?". `AfterAnswer::ShowChosen` shows the person how they were understood.

## A model that plays a person

The other use is before people come: [a rehearsal](./testing#a-rehearsal).
