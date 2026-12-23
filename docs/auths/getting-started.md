# Getting started

## Install

```bash
composer require eugene-erg/auths
```

PHP 8.3 or newer and a [PSR-20](https://www.php-fig.org/psr/psr-20/) clock, for example `symfony/clock`. The library has no tables and sends nothing itself: you implement a few small interfaces.

Until 1.0 a minor version may change what is public.

## Sign in by a code

Three things are yours: how a code is delivered, where challenges are kept ([Storage](./storage) has the SQL), and a secret.

```php
use EugeneErg\Auths\Otp\CodeSenderInterface;
use EugeneErg\Auths\ValueObjects\Action;
use EugeneErg\Auths\ValueObjects\ChannelAddress;

final readonly class EmailSender implements CodeSenderInterface
{
    public function send(ChannelAddress $to, string $code, Action $action, DateTimeImmutable $expiresAt): void
    {
        mail($to->value, 'Your code', "$code signs you in. If it was not you, ignore this letter.");
    }
}
```

```php
use EugeneErg\Auths\Otp\Otp;
use EugeneErg\Auths\ValueObjects\ProviderType;

$otp = new Otp(new ProviderType('email'), new EmailSender(), $challenges, $clock, $secret);
$signIn = new Action('sign-in');

// the form with the email
$started = $otp->start(new ChannelAddress(strtolower(trim($_POST['email']))), $signIn);
$_SESSION['challenge'] = $started->id->value;
// say "If the address is right, we have sent a code", whatever the address

// the form with the code
$proof = $otp->verify(new ChallengeId($_SESSION['challenge']), $_POST['code'], $signIn);
```

`$secret` is at least 32 random bytes from your configuration, not from the database.

## From a proof to a user

```php
use EugeneErg\Auths\Identity\Identities;

$identities = new Identities($identityRepository, $clock);
$userId = $identities->ownerOf($proof);

if ($userId === null) {
    $userId = $users->create();             // yours
    $identities->attach($userId, $proof);
}

session_regenerate_id(true);
$_SESSION['user'] = $userId->value;
```

Every other way ends with the same lines.

## Next

- More ways: [OAuth](./oauth), [a message to a bot](./bots), [a password](./passwords).
- Several addresses for one user, and what to do when an address is taken: [Proofs and users](./identities).
- The repositories and their SQL: [Storage](./storage).
- Whole tasks: [Recipes](./recipes).
- The reference: [the readme of the package](/auths/packages/auths).
