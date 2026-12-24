# Messages

A step says what to ask, not how it looks in a messenger:

```php
Message::text('Your order: ', Span::bold('Margherita, 40 cm'))
    ->paragraph('We will bring it in an hour.')
    ->attach(Attachment::image('https://example.com/margherita.jpg'))
    ->choices(...Answer::cases())
    ->link('Terms of delivery', 'https://example.com/delivery');
```

There is no markup in a text: a name with an asterisk stays a name with an asterisk.

## Answers to choose from

An enum with `LabelInterface`, or `Option` for what is known only at run time:

```php
Message::text('Which pizza?')
    ->choices(...array_map(fn (Pizza $pizza) => new Option((string) $pizza->id, $pizza->name), $this->menu));
```

A press gives the enum or a `Choice` with the value. One may also write the label or its number. A button nobody waits for is an exception when the question is asked, not when a person presses it.

After the answer the buttons are taken away. `afterAnswer(AfterAnswer::ShowChosen)` writes the answer in place of them, `Keep` leaves them.

## An answer to a message

`Message::text('In the area of the city only.')->asReply()` quotes the message of the person. It helps in a group, where several talk at once. After a press of a button there is nothing to quote, and it changes nothing.

## What does not fit

Every messenger has limits, and [its channel](./channels) names them. The library lays a message out within them:

| Does not fit | What is done |
|---|---|
| too many buttons, or a long label | a numbered list in the text; "2" and the label are both understood |
| a long text | several messages, cut between paragraphs, lines or words; the buttons are under the last |
| several files, or a long text under one | the files first, the text with the buttons last |
| a file where there are no files | a link |
| bold and italic | a plain text |

Nothing is cut in silence. [Explorer](./testing) tells which messages change in which channel.

## In the language of the person

Put a `Phrase` in place of a string: a key, and what to put into the text.

```php
Message::text(new Phrase('taxi.car', ['name' => Span::bold($this->name)]))
    ->choices(...Car::cases());

enum Car: string implements LabelInterface
{
    case Small = 's';
    case Big = 'b';

    public function label(): Phrase
    {
        return new Phrase('car.' . $this->value);
    }
}
```

The words are yours. Any translator will do; here is ICU from the extension `intl`:

```php
final readonly class Texts implements TextsInterface
{
    public function text(string $key, array $params, Turn $turn): string
    {
        $language = $turn->language ?? 'en';

        return (string) (new MessageFormatter($language, $this->patterns[$language][$key]))->format($params);
    }
}

new Engine($scenarios, $storage, $clock, $router, texts: new Texts($patterns));
```

- A `Span` inside a phrase keeps its look wherever the language puts it: "**Ann**, which car?" and "Which car, **Ann**?".
- A usual string is said as it is: a name from a database is never taken for a key.
- `Turn::$language` is what the messenger tells; it is remembered with the dialog, so a reminder speaks it too. If your user has chosen a language, take it by `Turn::$user`.
- A written label is understood in the language of the person. A button works even after the language or the translation has changed.
