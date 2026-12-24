# Testing a scenario

## A talk

`Talk` goes through a scenario in memory. Between any two answers the state goes through JSON, as it would through a database.

```php
Talk::with(new PizzaScenario($shop))
    ->start(new PizzaStart(7))
    ->press(Size::Big)
    ->say('Main street, 5')
    ->signal(new OrderPaid(700))
    ->assertResult(new Ordered(700));
```

- `wait('PT1H')` moves the time, and reminders come.
- `undelivered()` says that the question has not come.
- `answerPassed(new AskSize(7), Size::Small)` answers an earlier question.
- `assertAsked()`, `assertSaid()`, `assertClosed()`, `assertPassed()` look at where it is; `isGoing()` and `stepName()` tell it without an assertion.
- Instead of phrases it says their keys; `texts($texts, 'ru')` gives the real ones.

## A walk through everything

`Explorer` presses every button, writes what it is given, is silent, does not get messages:

```php
$found = Explorer::of(new PizzaScenario($stub))
    ->answers(AskAddress::class, 'Main street, 5', 'The Moon')
    ->answers(WaitPayment::class, new OrderPaid(700))
    ->channel('whatsapp', new Limits(buttons: 3, label: 20))
    ->texts($texts, 'ru')
    ->explore(new PizzaStart(7));

self::assertSame([], $found->problems());
```

It finds:

- exceptions, with the way that leads to them;
- circles from which there is no way out, and steps no way leads to;
- messages a channel cannot send;
- keys without a translation, if your texts throw on an unknown key.

`$found->changes` tells which messages look otherwise in a channel, `$found->messages` has all of them: the texts can be read without going through the talk. Give it stubs, not a real shop: it calls the methods many times.

A scenario that gathers a list has no end of states. The walk stops after 2000 of them; `atMost(200)` makes it shorter.

## A rehearsal

A model plays a person who is in a hurry, makes mistakes and changes their mind:

```php
$recording = Rehearsal::of(new PizzaScenario($stub))->play($player, new PizzaStart(7));

echo $recording->toText();  // to read
echo $recording->toTest();  // the same way for Talk
```

`$player` is your `PlayerInterface`: it gets a question and all that was said, and gives an answer. `$recording->stuckAt` names the step where the player has left or was asked the same four times.

A model answers in another way every time, so this is a search, not a test for CI. What it finds becomes a test by `toTest()`.

## A scheme

```php
echo $scenarios->map(PizzaScenario::class)->toMermaid();
```

It is read from the types, so it is never out of date.
