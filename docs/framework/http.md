# Addresses of your own

What the front needs goes [through sync](./sync). A route is for the rest: a webhook, a file, signing in, [the check of health](./deploying#does-it-work).

```php
$module->uses(WebModule::class);
$module->route('GET', '/rates', ShowRates::class, new ForEveryone());
```

The handler is a class of PSR-15, with its services in the constructor:

```php
final readonly class ShowRates implements RequestHandlerInterface
{
    public function __construct(private Rates $rates, private ResponseFactoryInterface $responses, private StreamFactoryInterface $streams) {}

    public function handle(ServerRequestInterface $request): ResponseInterface
    {
        return $this->responses->createResponse()
            ->withHeader('Content-Type', 'text/csv')
            ->withBody($this->streams->createStream($this->rates->csv()));
    }
}
```

## Who may open it

The last argument cannot be left out. `new ForEveryone()` says aloud that all may; `SignedIn::class` lets in [those who have signed in](./sign-in); another server of yours tells a secret:

```php
$module->settings(HookSettings::class);
$module->bind(SharedSecret::class, static fn(HookSettings $settings): SharedSecret => new SharedSecret('X-Hook-Secret', $settings->secret?->reveal()));
$module->route('POST', '/hooks/tasks/{times}', AddByHook::class, SharedSecret::class);
```

A way of your own is a class with one method, `Access::decide()`. When it answers by a `Caller`, the handler knows who has come: `Caller::of($request, Partner::class)`.

Many addresses for the same people go into a file of their own:

```php
$module->routes(new ForEveryone(), new SignInRoutes());

final readonly class SignInRoutes implements RouteGroup
{
    public function define(Group $routes): void
    {
        $routes->post('/sign-in/code', SendCode::class);
        $routes->post('/sign-in', LetIn::class);
    }
}
```

Two routes for the same requests do not pass [the check](./check), and the order of the routes does not matter.

## The input

A class says where every field is and what it may be, by the attributes of [assert-http](/assert/http):

```php
final readonly class HookedTask
{
    public function __construct(
        #[Path, A\Between(1, 9)] public int $times,
        public string $owner,
        #[A\Length(min: 1, max: 200)] public string $title,
    ) {}
}
```

```php
public function __construct(private Requests $requests, private Tasks $tasks, private ResponseFactoryInterface $responses) {}

public function handle(ServerRequestInterface $request): ResponseInterface
{
    $input = $this->requests->read($request, HookedTask::class);   // or the client gets 422 with its fields
    // …
}
```

## The answer

An object is written by `ResponseWriter` of the same library:

```php
return $this->answers->write(Output::of(new SentCode($id)));      // private ResponseWriter $answers
```

## Errors

All of them are `application/problem+json` of RFC 9457:

| What happened | The answer |
|---|---|
| no such address, another method, closed | 404, 405, 401 or 403 |
| the input breaks the rules, or cannot be read | 422 with the fields, or 400 |
| an exception of yours that is a `Failure` | its status and its text |
| any other exception | 500 without a word about the reason: that goes to the log |

```php
#[Status(409)]
final class TooManyTasks extends FailureException {}

throw new TooManyTasks('Nine are too many.');
```

The log is `LoggerInterface`. Until a module binds and shares it, that is the log of PHP.

### Which line of the log

Every answer has a header `X-Request-Id`, and every line that was told to the log meanwhile has the same number:

```
[error] It is broken. {"request":"a8d17dae77eedc2efff1d66f9baf2d44"}
```

Show it with an error: a user who sends it to you has named the line. The page may read it from another domain too.

A logger of your own gets the number from `NumberedLog`:

```php
$module->bind(LoggerInterface::class, static fn(RequestNumber $number): LoggerInterface
    => new NumberedLog(new Logger('shop'), $number));
$module->share(LoggerInterface::class);
```

When the web server gives a number in the same header, that one is taken, and the log of nginx may have it too:

```
fastcgi_param HTTP_X_REQUEST_ID $request_id;
```

## A front on another domain

`CorsModule` lets the pages of `CORS_ORIGINS` ask the application:

```bash
CORS_ORIGINS="https://shop.example, https://admin.shop.example"
```

Always keep the module in `app.php`, and leave the variable out where the front is on the same domain: then no other site is allowed. Headers of your own are named in the code: `new CorsModule(['X-Organization-Id'])`. It is a rule for browsers, and protects nothing from the others.

## Inside of something else

`serve()` reads the request and writes the answer. `http()` gives the same application as a handler of PSR-15: for the tests, for a server that lives long, and for a place inside of an application that you have already.
