# Recipes

## Sign in and register by one form

The person types an email and a code; whether they are new is decided after the code.

```php
try {
    $proof = $otp->verify(new ChallengeId($_SESSION['challenge'] ?? ''), $_POST['code'] ?? '', $signIn);
} catch (VerificationFailedException) {
    exit('The code is wrong or has expired.');
}

$userId = $identities->ownerOf($proof);

if ($userId === null) {
    $userId = $users->create();

    if ($identities->attach($userId, $proof) === AttachResult::OwnedByAnother) {
        // two forms were sent at the same time, and the other was first
        $users->delete($userId);
        $userId = $identities->ownerOf($proof);
    }
}

session_regenerate_id(true);
$_SESSION['user'] = $userId->value;
```

More: [Proofs and users](./identities).

## Reset a password

A reset is a proof of the email with an action of its own.

```php
$reset = new Action('reset-password');
$started = $otp->start($email, $reset);
// …
$proof = $otp->verify($started->id, $code, $reset);
$userId = $identities->ownerOf($proof);

if ($userId !== null) {
    $users->setPasswordHash($userId, $hasher->hash($newPassword));
    $sessions->closeAll($userId);
}
```

Say the same whether there was a user or not. More: [A password](./passwords).

## Confirm a payment

```php
$pay = new Action('pay:' . $payment->id);
$started = $otp->start($emailOfTheUser, $pay, $currentUserId);
// …
$proof = $otp->verify($started->id, $code, $pay);

if ($identities->ownerOf($proof)?->value !== $currentUserId->value) {
    throw new RuntimeException('Confirmed by an address of somebody else.');
}

$payments->execute($payment);
```

With the id in the action a code for one payment does not confirm another. More: [One code, one action](./codes#one-code-one-action).

## Sign in by Telegram

The whole site and bot, with a storage in SQLite: [telegram-sign-in](https://github.com/EugeneErg/dialogs/tree/main/examples/telegram-sign-in). What to look out for: [A message to a bot](./bots).
