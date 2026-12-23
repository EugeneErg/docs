# Why a library for sign-in

Sending six digits by email looks like an hour of work. Then somebody tries all the million of them, two requests spend one code twice, the form answers "no such email", and a code sent for a sign-in confirms a payment. A framework solves this for its own users table and its own requests; outside of it you write it again.

Auths has the part that is easy to get wrong, and no other:

```php
$started = $otp->start(new ChannelAddress('user@example.com'), $signIn); // the same for any address
$proof = $otp->verify($started->id, $codeFromTheForm, $signIn);          // or one error for every reason
$userId = $identities->ownerOf($proof);                                  // sign in, or register
```

- **Every way ends in the same place.** [A code](./codes), [OAuth](./oauth) and [a bot](./bots) give a `Proof`; adding a way does not change what comes after it.
- **The address must be proved.** [`attach()`](./identities) takes a proof and not a string, and an address of another user is a result you must handle, not an account taken over in silence.
- **A code is for one thing.** It carries an action: sent to sign in, it does not confirm a transfer.
- **It tells strangers nothing.** [Whether an address has an account](./privacy) cannot be learned from an answer, an error or the time they take.
- **Your tables, your framework.** You implement [small repositories](./storage) and keep users, sessions and texts.

## When not to use it

- **Your framework does it and you are content.** Laravel and Symfony have sign-in for their own applications, with sessions, forms and reset of passwords.
- **You want a ready users table and registration.** [delight-im/auth](https://github.com/delight-im/PHP-Auth) brings the tables, the sessions and the roles.
- **You issue tokens to other applications.** That is an authorization server: [league/oauth2-server](https://oauth2.thephpleague.com/).
- **Passkeys and authenticator apps.** They are not here yet; [web-auth/webauthn-lib](https://github.com/web-auth/webauthn-lib) and [spomky-labs/otphp](https://github.com/Spomky-Labs/otphp) are made for them.

How it differs from the libraries nearest to it: [Comparison](/auths/comparison).
