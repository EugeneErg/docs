# Time and events

Not only a person moves a dialog. For each of the others a scenario has a method, as for an answer.

## Silence

```php
#[Step('pizza.size')]
#[RemindAfter('PT1H', 'P1D')]
final readonly class AskSize implements StepInterface
```

```php
public function silence(AskSize $step, Silence $silence): Abandoned|Repeat
{
    return $silence->number === 1 ? new Repeat('Are you here?') : new Abandoned();
}
```

Call `$engine->tick()` every minute, from any number of processes: nobody is reminded twice.

- The time goes from the moment the question **has come**. While the network is down, the person is not silent, they have seen nothing.
- After a day of a dead server "Are you here?" and "The time is over" do not come together: the second is counted from the first.
- While the person talks to another dialog of ours, this one does not remind.

## Events

The person has paid, an operator has answered. The class of an event is yours:

```php
public function paid(WaitPayment $step, OrderPaid $event): Ordered
{
    return new Ordered($event->order);
}
```

```php
$engine->signal($dialogId, new OrderPaid(700), eventId: $payment->id);
$outbox->deliver();
```

`$dialogId` is in `Turn::$dialogId`: keep it with the order. With an `eventId` a bank may repeat its request as many times as it likes.

This is also the way for slow work: a method gives a step that waits, a queue does the work and sends the event.

## A question that has not come

The bot is blocked, the day in which WhatsApp lets one answer is over. The scenario is told:

```php
public function undelivered(AskSize $step, Undelivered $undelivered): Abandoned
{
    return new Abandoned();
}
```

Without such a method the dialog is closed. It may ask in another way, but after three failures in a row the dialog is closed anyway.

## The end of a dialog

`receive()`, `signal()` and `start()` return an `Outcome` with the result. A dialog may also end in `tick()` or in sending, so there is a listener:

```php
final readonly class Orders implements ListenerInterface
{
    public function closed(Closed $dialog): void
    {
        if ($dialog->result instanceof Ordered) {
            $this->add($dialog->result, $dialog->user);
        }
    }
}
```

It runs in the transaction of the dialog: the order is saved together with its end, or neither is. `Closed::$reason` tells a finished dialog from one that was replaced, cancelled by `$engine->cancel($dialogId)`, or could not be delivered.
