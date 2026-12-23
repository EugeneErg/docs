# Why a library for dialogs

A bot that answers one message is a function. A bot that asks two questions has to remember, between two requests, who was asked what. Then a person answers the first question again, presses a button of yesterday, writes two messages in a second; the messenger repeats a webhook; the process dies after the state was saved and before the question was sent. Each of them is a small thing, and each breaks a bot that keeps "the current step" in a cache.

With Dialogs you write the talk:

```php
public function answer(Turn $turn): Transition
{
    if ($turn->step instanceof AskAddress) {
        return new Finish(['size' => $turn->step->size, 'address' => $turn->message->text], new Bye());
    }

    return new Ask(new AskAddress($turn->message->text ?? ''));
}
```

- **The state is a value, not a script in the middle.** What is stored is the [name of a step and its data](./scenarios) as JSON, not a serialized object or closure: a new version of your code reads it.
- **Every message has one place to go.** [Six rules in a fixed order](./routing): a repeated one, a command, a reply, the current dialog, a fallback, nowhere.
- **Saved first, sent after.** The dialog and [what it says](./channels) are written in one transaction.
- **One chat, one at a time.** The [storage](./storage) holds a lock of the chat, so two quick messages do not start two dialogs.
- **You can test a talk without a messenger.** Give it a storage in memory and a channel that writes down what was said.

## When not to use it

- **Commands without a memory.** A bot that answers `/weather` needs a client of the Bot API only, for example [ours](/telegram/).
- **You want a whole framework for Telegram,** with handlers, middleware and menus: [Nutgram](https://nutgram.dev/).
- **A free talk with a language model.** There are no steps in it; you need a history of messages, not a script.
- **A long process of a company,** with people, deadlines and approvals: [symfony/workflow](https://symfony.com/doc/current/workflow.html) or a workflow engine.

How it differs from conversations in bot frameworks: [Comparison](/dialogs/comparison).
