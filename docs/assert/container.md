# Services and their wiring

A container usually tells what is wrong with it when a service is first asked for, one problem at a time. [assert-container](/assert/packages/container) goes over the whole application without building any of it, and tells everything at once. It is a PSR-11 container and knows no framework.

```bash
composer require eugene-erg/assert-container
```

## Say only what a constructor cannot

```php
use EugeneErg\AssertContainer\Container;

interface Mailer {}

final readonly class HttpMailer implements Mailer
{
    public function __construct(private MailSettings $settings) {}
}

final readonly class SignUp
{
    public function __construct(private Mailer $mailer) {}
}

$container = new Container([
    Mailer::class => HttpMailer::class,
    MailSettings::class => static fn(): MailSettings => $environment->hydrate(MailSettings::class),
]);

$container->get(SignUp::class);
```

Nothing is said of `SignUp` and `HttpMailer`: their constructors name what they need. For the others there is the class that stands for an interface, a closure, an object that is ready, or an array with the data of the constructor, checked by the [attributes of the class](./classes). `MailSettings` and `$environment` are those of [Settings from the environment](./environment).

## Check the wiring in CI

```php
use EugeneErg\AssertEnv\Secret;

$container = new Container([MailSettings::class => ['MAIL_PER_MINUTE' => 1000, 'MAIL_TOKEN' => new Secret('…')]]);

foreach ($container->inspect(SignUp::class)->problems as $problem) {
    echo $problem->text(), PHP_EOL;
}
```

```
Mailer: It cannot be built: say which class stands for it. (needed by SignUp, as mailer)
MailSettings: MAIL_PER_MINUTE must be greater than or equal to 1 and less than or equal to 600
```

Name the classes your application begins with, such as its controllers and commands: what they need is found by itself. `inspect()` makes no object and calls no closure, so it needs neither a database nor the variables of the environment. What a closure makes is checked only when it is called; check the variables themselves [at the start](./environment#check-them-all-at-the-start).

`unchecked` of the same result tells what only the objects can, and `needs` who takes what: with it you write rules of your own, such as which part of the application may use which.

## When you do not need it

- **In Laravel and Symfony** the container of the framework is already there.
- **A new object for each call** is not what it does: every service is one for all. Give a service that makes them.
- **Classes are not looked for in folders**, and which of two classes stands for an interface is not guessed: you say it.

To put the same check into a container of your own, see [Writing a container](./containers).
