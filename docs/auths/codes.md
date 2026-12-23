# A code by email or SMS

```php
$otp = new Otp(new ProviderType('email'), $sender, $challenges, $clock, $secret);

$started = $otp->start(new ChannelAddress('user@example.com'), new Action('sign-in'));
$proof = $otp->verify($started->id, '123456', new Action('sign-in'));
```

One `Otp` serves one channel. For SMS make another, with `new ProviderType('sms')` and its own sender.

## What it does for you

- The code is random digits, sent once and stored as a hash with the key `$secret`: six digits are found from a plain hash at once.
- Five attempts for a code. The attempt is counted before the code is compared, so guesses made at the same time do not pass the limit.
- Five codes an hour for an address, whether it has an account or not; then `TooManyChallengesException`.
- A code works once, for five minutes, and only for its action.

Every failure is one `VerificationFailedException`.

## Changing the limits

```php
$policy = new OtpPolicy(digits: 8, maxAttempts: 3, maxChallenges: 3, ttl: new DateInterval('PT10M'));
$otp = new Otp($type, $sender, $challenges, $clock, $secret, $policy);
```

Fewer than six digits are refused.

## One code, one action

```php
$started = $otp->start($email, new Action('transfer'), $currentUserId);
$proof = $otp->verify($started->id, $code, new Action('transfer'));
```

The sender gets the action too: say in the message what the code is for. People share a code easily when it does not say "this moves your money".

A proof tells that the code came to the address, not that the address is of the current user. Before you do what was confirmed, compare: `$identities->ownerOf($proof)?->value === $currentUserId->value`.

## What is left to you

- **One form of an address.** `A@example.com` and `a@example.com` are two addresses for the library, each with its own limit. Bring them to one form before `start()`.
- **A limit by IP.** The library limits an address; one computer that asks codes for a thousand addresses is seen only by you.
- **A sender that keeps quiet.** If it fails only for unknown addresses, it tells who has an account. See [Who has an account is a secret](./privacy).
