# Scenarios and steps

A scenario is a class with the attribute `#[Scenario]`. Each public method takes a step, an answer and, if it wants, a `Turn`: who, where and when. What it returns is what comes next.

```php
public function size(AskSize $step, Size $size, Turn $turn): AskAddress
```

Dependencies come by the constructor. Give `Scenarios` a factory, and a container makes them:

```php
new Scenarios([PizzaScenario::class], fn (string $class): object => $container->get($class));
```

All that is wrong is told at once, when `Scenarios` is created: a step without a way out, two methods for one answer, a result nobody takes, data that cannot be stored.

## Answers

The type of the second parameter says what suits:

| Type | What suits |
|---|---|
| an enum with labels | its button, the number or the text of the button |
| `Choice` | the same for answers from a database: `new Option('7', 'Margherita')` |
| `string` | any text, also what is written under a file |
| `int`, `float`, `DateTimeImmutable` | a text that reads so: `31.12.2026`, `2026-12-31 18:30` |
| a class with `ParsedInterface` | a text its `parse()` takes, an e-mail for example |
| `Files`, `Contact`, `Location` | that part of a message |
| any class of yours | a part your channel makes, or [an event](./time#events) |
| `Silence`, `Undelivered` | [nobody has answered, the question has not come](./time) |
| `Stale` | an answer [to an earlier question](#an-answer-to-an-earlier-question) |
| `Unclear` | nothing of the above has suited |

Types may be joined: `Size|string` is a button or words of one's own. The exact type is tried first, `string` the last. Without a method for `Unclear` the question is asked again.

## What comes next

| | |
|---|---|
| a step | its question is asked |
| a result | the dialog is over, `message()` of the result is the farewell; `null` ends it in silence |
| a start of another scenario | this one ends, that one begins |
| `new Repeat('Is it a real address?')` | the same question, with a remark |
| `new Back()` | the step before, with its data |
| `new Pass()` | "it is not for me": the message goes to [the router](./routing), and this question waits |

## An answer to an earlier question

People scroll up and press a button of a question that has been passed. By default nothing happens: an old "Pay" pays nothing. To let them back, add a method:

```php
public function changed(AskAddress $step, Stale $stale): AskSize|Repeat
{
    return $stale->step instanceof AskSize ? $stale->step : new Repeat();
}
```

## A consent

A step with `#[ExactAnswer]` takes only what is on a button, pressed or written. Neither a free text nor [a guess of a model](./ai) gets there: "well, maybe" is not "pay".

## One scenario inside another

An address is asked in an order and in a profile. A step may ask not by a question but by a whole scenario:

```php
#[Step('pizza.delivery')]
final readonly class PickAddress implements SubdialogInterface
{
    public function __construct(public int $pizza, public Size $size)
    {
    }

    public function start(): AddressStart
    {
        return new AddressStart();
    }
}
```

Its result comes as any other answer:

```php
public function delivery(PickAddress $step, Address $address): Ordered
```

A method is needed for every result it may end with; a forgotten one is told at the start. `Unfinished` comes when it has ended without a result.

## What a method may do

Methods run inside the transaction of the storage. What they write to the same database is saved with the dialog or not at all: a good place for a row of an order.

Do not call there what is slow or cannot be undone. Go to a step that waits, do the work in a queue and tell the dialog [by an event](./time#events).

## What a step may hold

Scalars, `DateTimeImmutable`, enums with values, lists and simple objects of the same. A list of objects names their class:

```php
public function __construct(#[Items(Line::class)] public array $lines)
```
