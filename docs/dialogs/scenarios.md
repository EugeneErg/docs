# Scenarios and steps

A dialog stands on a step and waits. An answer gives a transition:

| | |
|---|---|
| `new Ask($step)` | says the step and waits for an answer |
| `new Finish($result, $farewell)` | ends the dialog; the last words are optional |
| `new SwitchTo('support', $context)` | ends this dialog and starts another scenario |

A dialog that has ended never opens again.

## A wrong answer

Ask again. Put the reason into the step, so that the channel can say it:

```php
return new Ask(new AskSize(again: true));
```

## An answer to an earlier question

People scroll up and press the button of a question already answered. `$turn->step` is the step they answer to; `$turn->isCurrent` is false when it is not the last:

```php
public function answer(Turn $turn): Transition
{
    if (!$turn->isCurrent && !$turn->step instanceof AskSize) {
        return new Ask($turn->current);          // only the size may be changed: ask the current one again
    }

    // …an answer to AskSize goes back to it, and the talk goes on from there
}
```

A scenario that does not look at `isCurrent` goes on from the step that was answered.

## What a scenario may do

`start()` and `answer()` run inside the transaction of the storage. What they write to the same database is saved with the dialog or not at all: a good place for a row of an order.

Do not call there what cannot be undone, such as a payment or a letter. Finish with a result and do it after `receive()`:

```php
$outcome = $engine->receive($message);

if ($outcome->status === OutcomeStatus::Finished && $outcome->dialog->scenario === 'pizza') {
    $orders->create($outcome->dialog->result);
}
```

## Context

What the scenario must know from the start is its context. It is stored as JSON and comes back in every turn as `$turn->context`; the library does not look into it.

```php
$engine->start($chat, new Start('pizza', ['source' => 'site', 'customer' => 17]));
```

## Changing a scenario in production

Dialogs live longer than a release. What is stored is the name of a step from `steps()` and its data:

- keep a removed step in `steps()` until its dialogs are over: without it an answer to them is an `UnknownStepException`;
- rename the class as you like, the name in `steps()` stays;
- in `fromArray()` expect data written by the previous version.
