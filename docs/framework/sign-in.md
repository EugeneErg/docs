# Signing in

`SignInModule` keeps in your database what [Auths](/auths/) and sessions have to remember. How a code is sent, who may register and what the pages look like stays yours.

```php
// app.php
new SignInModule(),
new CodeModule(),      // yours, below
```

In the skeleton remove `src/Site/Everybody.php` and its two lines in `SiteModule`: who asks is told by the session now. A guest gives no commands, so the tests of the example will need [a user](./testing#as-the-front-does). Then `php console migrate`.

## A code by email

A module binds the ways to sign in that it has. This one sends a code:

```php
final class CodeModule implements Module
{
    public function define(Definition $module): void
    {
        $module->uses(SignInModule::class, WebModule::class);
        $module->settings(CodeSettings::class);
        $module->bind(CodeSenderInterface::class, CodesByMail::class);
        $module->bind(Otp::class, static fn(CodeSenderInterface $sender, ChallengeRepositoryInterface $challenges, ClockInterface $clock, CodeSettings $settings): Otp
            => new Otp(new ProviderType('email'), $sender, $challenges, $clock, $settings->secret->reveal()));
        $module->routes(new ForEveryone(), new SignInRoutes());
        $module->route('POST', '/sign-out', LetOut::class, SignedIn::class);
    }
}
```

`CODE_SECRET` is at least 32 random bytes. The first address sends the code, and says the same whether it knows the email or not:

```php
$asked = $this->requests->read($request, AskedCode::class);
$sent = $this->otp->start(new ChannelAddress(strtolower($asked->email)), new Action('sign-in'));

return $this->answers->write(Output::of(new SentCode($sent->id->value)));
```

The second one checks it, and starts a session:

```php
$entered = $this->requests->read($request, EnteredCode::class);

try {
    $proof = $this->otp->verify(new ChallengeId($entered->id), $entered->code, new Action('sign-in'));
} catch (VerificationFailedException) {
    throw new WrongCode('The code is wrong or out of date.');   // #[Status(403)]
}

$user = $this->identities->ownerOf($proof);

if ($user === null) {                                    // a new one: here a row of your table of users is made
    $this->identities->attach(new UserId(bin2hex(random_bytes(16))), $proof);
    $user = $this->identities->ownerOf($proof) ?? throw new WrongCode();
}

return $this->answers->write(Output::of(new Entrance($this->sessions->start($user->value)->token)));
```

`Identities` and `Sessions` are taken in the constructor, and nothing is said about them in the module. The other ways end with the same lines: [OAuth](/auths/oauth), [a bot](/auths/bots), [a password](/auths/passwords).

The front sends the token back with every request, `Authorization: Bearer …`.

## Who asks

```php
$session = Caller::of($request, Session::class);   // in a handler whose access is SignedIn
$session->owner;                                   // the id of the user
```

```php
#[Read('orders', OrderView::class)]
public function orders(Context $context): array    // in sync
{
    $user = $context->account?->id;                // null is a guest
    // …
}
```

A guest gives no commands: sync answers him with 401. A read he may ask, and you decide what he sees.

To tell sync more than the id, the roles for example, bind and share `Accounts` of your own.

## A header or a cookie

An address looks for the token in one place, and its access says where:

| | |
|---|---|
| `SignedIn` | `Authorization: Bearer …`, for any client |
| `SignedInByCookie` | a cookie that the scripts of a page do not see. The address that lets in writes it: `$this->cookie->write($response, $started)`, with `SessionCookie $cookie` |

Sync has one place too, the header. For the cookie bind and share `TokenSource`:

```php
$module->bind(TokenSource::class, SessionCookie::class);
$module->share(TokenSource::class);
```

## Out

```php
$session = Caller::of($request, Session::class);
$this->sessions->end($session->owner, $session->id);
```

`endAll()` ends all of them: do it when a password is changed.

## What to remember

- **Check a code or a password outside of a transaction.** Rolled back, it would forget the attempt, and one could guess without end. The storage refuses it; so signing in is a route and not a command of sync.
- **`php console sign-in:forget`** every day removes old codes, attempts and sessions.
