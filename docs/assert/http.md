# HTTP

A request is not one array. The identifier is in the path, the page number in the query, a key in a header, the rest in the body, and everything but JSON arrives as text. `eugene-erg/assert-http` lets one class describe all of it. The class says where each field is and what it must be; you get an object, or errors that say where the wrong value was.

```bash
composer require eugene-erg/assert-http
```

It works with PSR-7 and knows no framework. [Laravel](./laravel#a-request-as-an-argument) and [Symfony](./symfony#a-request-as-an-argument) read the same classes from their own requests.

## A request as a class

```php
use EugeneErg\Assert\Attributes as A;
use EugeneErg\AssertHttp\Attributes\{Header, Path, Query};
use EugeneErg\AssertHttp\Psr\RequestReader;

final readonly class ChangeOrder
{
    /** @param list<Line> $lines */
    public function __construct(
        #[Path] #[A\Positive] public int $id,                          // /orders/{id}
        #[Header('Idempotency-Key')] #[A\Uuid] public string $key,
        #[A\Count(min: 1)] #[A\Each(Line::class)] public array $lines, // a key of the body
        #[Query] public bool $notify = false,                          // ?notify=true
        public ?string $note = null,                                   // a key of the body
    ) {}
}

$change = (new RequestReader())
    ->read($request, ['id' => '7'])      // a PSR-7 request and the variables of the route
    ->hydrate(ChangeOrder::class);

$change->id;      // 7, an int
$change->notify;  // true, a bool
```

- `#[Path]`, `#[Query]`, `#[Header]` and `#[Cookie]` take the name of the field, or the name you give.
- A field with none of them is a key of the body. `#[Body]` takes the whole body: a list, a text.
- Everything Assert has for [classes](./classes) works: nested classes, enums, dates, comparisons of fields.

## Text becomes types

The path, the query, the headers, the cookies and forms carry only text. The type of the field decides what the text is: `"7"` is an int for an `int`, `"true"` and `"1"` are true for a `bool`, and `"007"` stays `"007"` for a `string`. Text that is not of the type stays text, so the rules can tell about it. JSON has types of its own and is taken as it is.

A class read from one value, with a method of [`#[FromData]`](./classes#one-value-as-an-object), is that value here too: for `Weight::ofGrams(int $grams)` the text `1500` becomes the int the method takes.

For a list, name the type of its elements: `#[Query] #[A\Each(new A\Type('int'))] public array $ids`.

## Errors say where

For `PUT /orders/x?notify=maybe` with a wrong key and a zero quantity, `hydrate()` throws one exception with all of it:

```
path.id must be of type int, string given
header.Idempotency-Key must be a UUID
lines[0].qty must be greater than 0
query.notify must be of type bool, string given
```

### As an answer

A client needs this as data. The second argument of `hydrate()` gets a `Problem` (RFC 9457) made of the same violations. Put it into an exception of yours and write it where you handle exceptions:

```php
$change = $input->hydrate(
    ChangeOrder::class,
    static fn (array $violations, Problem $problem) => new RequestRefused($problem),
);

// where exceptions are handled; $writer is a Psr\ResponseWriter
return $writer->write(Output::of($e->problem), $e->problem->status)
    ->withHeader('Content-Type', 'application/problem+json');
```

Of the request above, two of its four errors shown:

```json
{
  "title": "Unprocessable Content",
  "status": 422,
  "type": "about:blank",
  "detail": "The request breaks the rules of its fields.",
  "errors": [
    {"in": "path", "pointer": "/id", "code": "type", "detail": "path.id must be of type int, string given"},
    {"in": "body", "pointer": "/lines/0/qty", "code": "greaterThan", "detail": "lines[0].qty must be greater than 0"}
  ]
}
```

A form can find its field by `in` and `pointer`, without parsing messages. The packages of Laravel and Symfony do all of this themselves.

A body that cannot be read at all, such as broken JSON, throws `UnreadableInput` before any rule runs: a 400, not a 422.

## Lists and objects in a URL

There are several ways to write a list in a query, and OpenAPI has a name for each. The attributes use the same names and the same defaults:

| Attribute | `[3, 4, 5]` |
|---|---|
| `#[Query]` | `id=3&id=4&id=5`, and `id[]=3&id[]=4` |
| `#[Query(explode: false)]` | `id=3,4,5` |
| `#[Query(style: Style::PipeDelimited)]` | `id=3\|4\|5` |
| `#[Path]`, `#[Header]`, `#[Cookie]` | `3,4,5` |

A filter like `?filter[status]=paid&filter[city]=Riga` is `#[Query(style: Style::DeepObject)]` over a field whose type is a class. The whole table, with the styles of a path, is in the [readme](/assert/packages/http#the-styles-of-openapi).

## Calling an API

The same attributes work in the other direction: they write an object into a request, each field in its place.

```php
final readonly class FindCustomers
{
    /** @param list<string> $tags */
    public function __construct(
        #[Path] public string $region,
        #[Query] #[A\Each(new A\Type('string'))] public array $tags = [],
        #[Query] public int $page = 1,
        #[Header('X-Request-Id')] public ?string $requestId = null,
    ) {}
}

// $factory is any PSR-17 factory
$request = (new RequestWriter($factory, $factory))->write(
    Output::of(new FindCustomers('eu', ['vip', 'new'], page: 2, requestId: 'abc')),
    'GET',
    'https://api.test/{region}/customers',
);
// GET https://api.test/eu/customers?tags=vip&tags=new&page=2
// X-Request-Id: abc
```

Then check what came back. An API that changed its answer fails here, with the name of the field, and not three calls later:

```php
$customer = (new ResponseReader())->read($client->sendRequest($request))->hydrate(Customer::class);
// email must be an email address
```

The status is not looked at: decide by it first which class the answer should be.

## Files

A file of a form is a field with the rules of files:

```php
#[A\FileSize(max: 5_000_000)] #[A\MimeType('image/*')] #[A\Extension('jpg', 'png')]
public SplFileInfo $photo,
```

To send files, give the writer `new Multipart()` in place of JSON.

## Other formats

JSON and forms are read by the `Content-Type` of the request. Another format is a class with a `Decoder`, and an `Encoder` to write it too:

```php
$reader = new RequestReader((new Decoders())->with('text/csv', new Csv()));
```

A field may also hold a format inside the body, such as a JSON string in a form: `#[Decoded(Json::class)]`. The [readme](/assert/packages/http#bodies-and-formats-of-your-own) shows both.

## What a controller answers

The package also has the words with which a controller says what it takes and answers: `#[FromRequest]`, `#[Status]`, `#[Responds]` and `FailureException`. They do nothing alone. [Laravel](./laravel) and [Symfony](./symfony) run them, and [OpenAPI](./open-api#a-document-of-the-routes) writes the document from them, so a controller is not tied to either.

## When you do not need it

- The data is only the body, already decoded: `Assert::hydrate(Order::class, $data)` is enough.
- Data from a queue, a file or a console command: they have no path and no headers.
- You want the errors of Laravel's form requests and nothing else: [`ValidatesWithAssert`](./laravel#a-form-request) works without it.
