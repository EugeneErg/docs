# Why a library for dialogs

A bot that answers one message is a function. A bot that asks two questions has to remember, between two requests, who was asked what. Then a person answers the first question again, presses a button of yesterday, writes two messages in a second, or says nothing at all. The messenger repeats a webhook. The process dies after the state was saved and before the question was sent. You deploy a version where the step is gone, and four hundred people stand on it. Each of these is a small thing, and each breaks a bot that keeps "the current step" in a cache.

With Dialogs you write only the talk:

```php
#[Scenario('pizza')]
final readonly class PizzaScenario
{
    public function start(PizzaStart $start): AskSize
    {
        return new AskSize($start->pizza);
    }

    public function size(AskSize $step, Size $size): AskAddress
    {
        return new AskAddress($step->pizza, $size);
    }

    public function address(AskAddress $step, string $address): Ordered
    {
        return new Ordered($step->pizza, $step->size, $address);
    }
}
```

- **The scheme cannot lie.** It is read [from the types of the methods](./scenarios), there is no second list of transitions to forget. PHPStan checks them as any other code.
- **Saved first, sent after.** The answer, the new step and [what is said](./channels) are one transaction; the messages of a chat are handled one after another.
- **Time is a part of the talk.** [Silence, a payment, a message that has not come](./time) are answers like the others: a method for each.
- **A new version reads old dialogs.** What is stored is the name of a step and its data. [A test](./versions) fails before you deploy a version that cannot read them.
- **You see it before people do.** [Explorer](./testing) presses every button and tells what it has found, a model can play a person in a hurry.
- **A model helps to understand, not to decide.** "The bigger one" becomes [an answer of your list](./ai), or nothing.

## When not to use it

- **Commands without a memory.** A bot that answers `/weather` needs a client of the Bot API only, for example [ours](/telegram/).
- **You want a whole framework for Telegram,** with handlers, middleware and menus: [Nutgram](https://nutgram.dev/).
- **You want storages, commands and middleware ready.** [ChatFlow](https://github.com/chatflowphp/core) is an engine of the same kind with all of them; [what differs](/dialogs/comparison).
- **Many messengers must work today.** Here only Telegram is ready, and a channel for another is yours to write. [Chat SDK for PHP](https://github.com/bootdesk/chat-sdk-core) and [BotMan](https://botman.io/) have adapters.
- **A free talk with a language model.** There are no steps in it; you need a history of messages, not a script.
- **A long process of a company,** with people, deadlines and approvals: [symfony/workflow](https://symfony.com/doc/current/workflow.html) or a workflow engine.

How it differs from the conversations of bot frameworks: [Comparison](/dialogs/comparison).
