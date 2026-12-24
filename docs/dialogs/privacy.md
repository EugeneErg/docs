# Personal data

## A journal of the talk

Dialogs keep what they need to go on. The whole talk is kept only if you ask for it: for an operator, for a dispute.

```php
final readonly class Journal implements JournalInterface
{
    public function heard(Heard $line): void
    {
        $this->add($line->message->chat, $line->user, $line->isHidden ? '(hidden)' : $line->chosen ?? $line->message->text());
    }

    public function said(Said $line): void
    {
        $this->add($line->chat, $line->user, $line->message->plain());
    }
}

new Engine($scenarios, $storage, $clock, $router, journal: new Journal($pdo));
```

It is called in the transaction of the dialog: the talk and the dialog are saved together.

## Secrets

```php
#[Step('card.number')]
#[Sensitive]
final readonly class AskCard implements StepInterface
```

The answer to such a step goes neither to the journal nor to [a model](./ai). It is so for a correction too, when the person replies to that question later.

On a field `#[Sensitive]` means that the value lives only while the dialog needs it:

```php
#[Step('card.name')]
final readonly class AskName implements StepInterface
{
    public function __construct(#[Sensitive] public string $card)
    {
    }
}
```

After the end nothing is left of it. In a result such a field must be nullable or have a default. One cannot return by `Stale` to a step that had one.

What this does not do: a password written when nobody has asked for it is an ordinary text, and goes to the journal. What a step itself shows is not hidden either.

## Deleting

How long to keep is yours to decide. `ForgetInterface` of the storage has:

```php
$storage->forget(new DateTimeImmutable('-30 days')); // dialogs that are over, old events and links
$storage->forgetUser($userId);                       // all of one user, in all messengers
$storage->forgetPerson('telegram', $person);
$storage->forgetChat($chat);
```

Until `forget()` one may still reply to the last words of a dialog. The journal is yours to clean.
