# A password

```php
$hasher = new PasswordHasher();
$password = new Password($passwordRepository, $attempts, $hasher, $clock);

$hash = $hasher->hash($newPassword);              // store it with the user
$userId = $password->verify($login, $entered);    // UserId, or an exception
```

The library stores no passwords: the hash lies in your table of users, and `PasswordRepositoryInterface` gives it.

It returns a `UserId` and not a `Proof`: a password proves an account, not that somebody owns an address.

## What it does for you

- An unknown login and a wrong password are one `VerificationFailedException` and take the same time.
- Ten attempts for a login in 15 minutes, then `TooManyAttemptsException`, whether there is such a user or not. The right password starts the count anew.
- Hashes of `password_hash()` you have already go on working, and are made anew with the settings of today at the next sign-in.
- Argon2id where PHP has it, else bcrypt. Bcrypt drops everything after 72 bytes, 36 Cyrillic letters, without a word; here such a password is refused by `hash()`.

```php
new PasswordHasher(minLength: 12);
new Password($passwordRepository, $attempts, $hasher, $clock, maxAttempts: 5, window: new DateInterval('PT1H'));
```

## What to know

- Ten wrong passwords close the sign-in by a password for 15 minutes for the owner too. Give people a second way, [a code](./codes) for example: it is not touched.
- Bring logins to one form before you store them and before `verify()`. "й" and "é" have two forms in Unicode: normalize passwords to NFC always or never.
- Passwords known from leaks are not checked: that is up to you.
