# Signing in

A code goes to an address, and whoever enters it is let in; a new address is a new user.

```php
// app.php
new SignInModule(),          // keeps in your database what has to be remembered
new SignInByCodeModule(),
```

```
CODE_SECRET="…"              # at least 32 random bytes
CODES_BY=log                 # or mail: by mail() of PHP, from MAIL_FROM
```

| | |
|---|---|
| `POST /sign-in/code` | sends a code to the `address`, answers by its `id`. It never says whether it knows the address |
| `POST /sign-in` | takes the `id` and the `code`, answers by the `user` and his `token` |
| `POST /sign-out` | ends the session of the token |

The front sends the token back with every request, `Authorization: Bearer …`. The forms for it are in `front` of [the skeleton](https://github.com/EugeneErg/skeleton).

`CODES_BY=log` writes the codes to the log of the server, so that you need no mail while you make the site. It has no default: nobody publishes such a site by an accident.

## Users of your own

By default there is no table of users: an id is made up, and everybody is let in. When you have one, tell the module of it:

```php
final readonly class Buyers implements Users
{
    public function __construct(private BuyersTable $buyers) {}

    public function register(Proof $proof): UserId
    {
        return new UserId((string) $this->buyers->add($proof->address->value));
    }

    public function mayEnter(UserId $user): bool
    {
        return !$this->buyers->isBlocked((int) $user->value);
    }
}
```

```php
$module->uses(SignInByCodeModule::class);
$module->bind(Users::class, Buyers::class);
```

- **`register()` is in one transaction** with writing down whose the address is. When something breaks, there is neither the user nor his address. When one new person signs in twice at the same moment, there is one user.
- **It may return `null`**, and then strangers are not registered: they get 403, after they have proved that the address is theirs.
- **When you block somebody**, end his sessions too: `$this->sessions->endAll($user)`. `mayEnter()` is asked only at the entrance.

## Another way for the code

A service of letters, an SMS or a messenger is a `CodeSenderInterface`:

```php
$module->bind(CodeSenderInterface::class, CodesBySms::class);
$module->share(CodeSenderInterface::class);
```

`CODES_BY` is not asked for then. What else may be yours:

| | By default |
|---|---|
| `Addresses` | emails, in small letters. It gives one form to an address however it is written, for by it a user is found. Bind it, there is no need to share |
| `OtpPolicy` | 6 digits for 5 minutes, 5 attempts, 5 codes an hour to one address. Bind and share: `['digits' => 8]` |
| `new SignInByCodeModule('phone')` | the kind of the addresses, `email` |
| `new SignInByCodeModule(in: '/in', out: '/out')` | the paths |

The limits are for an address. How many one computer may ask for is limited by the web server, `limit_req` of nginx.

## By Google, a bot or a password

A route of your own ends with the same lines, whatever the proof is:

```php
$user = $this->identities->ownerOf($proof);

if ($user === null) {
    $user = new UserId(bin2hex(random_bytes(16)));
    $this->identities->attach($user, $proof);
}

return $this->answers->write(Output::of(new Entrance($user->value, $this->sessions->start($user->value)->token)));
```

`Identities` and `Sessions` are taken in the constructor, and `SignInModule` is enough for them. How a proof is got: [OAuth](/auths/oauth), [a bot](/auths/bots), [a password](/auths/passwords).

## Who asks

```php
$session = Caller::of($request, Session::class);   // in a handler whose access is SignedIn
$session->owner;                                   // the id of the user
```

```php
#[Read('orders', OrderView::class)]
public function orders(Context $context): array    // in sync
{
    $user = $context->signedIn()->id;
    // …
}
```

## Who may

A route says who may open it, or it cannot be made. Sync is closed to a guest until a method opens itself:

```php
#[Read('news', NewsView::class), ForGuests]        // $context->account is null for a guest
```

It is so for `#[Read]`, `#[Lookup]` and `#[ListOf]`, each for itself: the front may ask for a record by its key without any list. What you forget to mark is refused, and is not seen by everybody. Commands are never for a guest.

What only some of the users may do is a `Right`, one class for sync and for the routes:

```php
final readonly class Moderator implements Right
{
    public function __construct(private Staff $staff) {}

    public function has(Account $account): bool
    {
        return $this->staff->isModerator($account->id);
    }
}
```

```php
#[Command('hideReview'), Needs(Moderator::class)]
$module->route('GET', '/reports', Reports::class, new Having(Moderator::class));   // 401 or 403 to the others
```

- **It is asked for at every request**, so a right taken away does not work at once.
- **`php console check` tells** a right that cannot be made, and one of another module that is not shared.
- **Whether a record is his is not a right.** Take his records only, `WHERE owner = :id`: one query, and nothing changes between the question and the answer.
- **There is no table of roles**: where they are kept is up to you.

To tell sync more than the id, the roles for example, bind and share `Accounts` of your own.

## A header or a cookie

An address looks for the token in one place, and its access says where:

| | |
|---|---|
| `SignedIn` | `Authorization: Bearer …`, for any client |
| `new Having(Moderator::class)` | as `SignedIn`, and he must have [the right](#who-may); `by: SignedInByCookie::class` looks into the cookie |
| `SignedInByCookie` | a cookie that the scripts of a page do not see. `new SignInByCodeModule(isByCookie: true)` writes it, and a route of your own by `$this->cookie->write($response, $started)`, with `SessionCookie $cookie` |

Sync has one place too, the header. For the cookie bind and share `TokenSource`:

```php
$module->bind(TokenSource::class, SessionCookie::class);
$module->share(TokenSource::class);
```

## Out

`POST /sign-out` does it. In a handler of yours:

```php
$session = Caller::of($request, Session::class);
$this->sessions->end($session->owner, $session->id);
```

`endAll()` ends all of them: do it when a password is changed.

## What to remember

- **Check a code or a password outside of a transaction.** Rolled back, it would forget the attempt, and one could guess without end. The storage refuses it; so signing in is a route and not a command of sync.
- **`php console sign-in:forget`** every day removes old codes, attempts and sessions.
