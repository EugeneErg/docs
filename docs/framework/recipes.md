# Recipes

## A webhook that adds records and sends letters

The other server tells a secret in a header. The rows and the letters about them are written together.

```php
$module->uses(DatabaseModule::class, WebModule::class);
$module->settings(HookSettings::class);
$module->bind(SharedSecret::class, static fn(HookSettings $settings): SharedSecret => new SharedSecret('X-Hook-Secret', $settings->secret?->reveal()));
$module->route('POST', '/hooks/tasks/{times}', AddByHook::class, SharedSecret::class);
$module->jobs(Letters::class);
```

```php
final readonly class AddByHook implements RequestHandlerInterface
{
    public function __construct(
        private Requests $requests,
        private Connection $database,
        private Tasks $tasks,
        private Jobs $jobs,
        private ResponseFactoryInterface $responses,
    ) {}

    public function handle(ServerRequestInterface $request): ResponseInterface
    {
        $input = $this->requests->read($request, HookedTask::class);

        $this->database->transaction(function () use ($input): void {
            for ($i = 0; $i < $input->times; $i++) {
                $id = $this->tasks->add($input->owner, $input->title);
                $this->jobs->add(new TellOfTask($id, $input->title));
            }
        });

        return $this->responses->createResponse(204);
    }
}
```

`SharedSecret` without a secret is closed to all, so a forgotten variable opens nothing. More: [Addresses of your own](./http), [The background](./jobs).

## Errors in a format of your own

```php
final readonly class OurProblems implements ProblemWriter
{
    public function __construct(private ResponseFactoryInterface $responses, private StreamFactoryInterface $streams) {}

    public function write(Problem $problem, ServerRequestInterface $request): ResponseInterface
    {
        return $this->responses->createResponse($problem->status)
            ->withHeader('Content-Type', 'application/json')
            ->withBody($this->streams->createStream(json_encode(['error' => $problem->detail ?? $problem->title], JSON_THROW_ON_ERROR)));
    }
}
```

```php
$module->uses(WebModule::class);
$module->bind(ProblemWriter::class, OurProblems::class);
```

More: [Errors](./http#errors).

## A log of your own

```php
$module->bind(LoggerInterface::class, static fn(): LoggerInterface => new Logger('shop', [new StreamHandler('php://stderr')]));
$module->share(LoggerInterface::class);
```

This one is [Monolog](https://github.com/Seldaek/monolog). The framework and the jobs write there too.

## A part of a site that you have already

`http()` is a handler of PSR-15. In Slim, for example, the new part lives under its own addresses:

```php
$shop = (require __DIR__ . '/../shop/app.php')->http(new Environment(getenv()));

$slim->any('/sync/{rest:.*}', static fn(ServerRequestInterface $request): ResponseInterface => $shop->handle($request));
```

More: [Inside of something else](./http#inside-of-something-else).
