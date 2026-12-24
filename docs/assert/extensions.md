# What you can add

Assert alone checks data in PHP and builds objects from it. It needs no other package and knows nothing about HTTP, frameworks or documents. Each of those is a small package around it, and all of them read the same thing: the class with attributes, or the rule, that you already have.

## By the task

| You want to | Add |
|---|---|
| [Read the path, the query, the headers, the cookies and the body of a request into one object](./http) | `assert-http` |
| [Write a request to somebody's API and check its answer](./http#calling-an-api) | `assert-http` |
| [Validate in Laravel: form requests, rules, controllers](./laravel) | `assert-laravel` |
| [Validate in Symfony: the validator, forms, controllers](./symfony) | `assert-symfony` |
| [Ask the database whether a value exists or is free](./database) | the package of your framework |
| [Get an OpenAPI document from the code](./open-api) | `assert-open-api` |
| [Get rules or classes from an OpenAPI document](./open-api#from-a-document-to-the-code) | `assert-open-api` |
| [Read the settings of an application from the environment](./environment) | `assert-env` |
| [Build services and check their wiring](./container) | `assert-container` |
| [Guard the arguments of a function in one line](./guards) | `assert-guard` |
| [Check phone numbers, postal codes, VAT and national numbers](./countries) | `assert-countries` |
| [Say the errors in the language of the user](./violations#machine-translation) | `assert-icu-i18n-translator` |
| [Use rules in PHPUnit or Pest](./testing) | `assert-phpunit` |
| [Get rows of a query as checked objects](#rows-of-a-query) | `preparer-assert` |

All of them are `eugene-erg/…`, but the last: `eugeneerg/preparer-assert`.

## What is usually installed together

**An API in Laravel.** Requests become objects, errors are answered as Laravel or as RFC 9457, and the document is written by a command:

```bash
composer require eugene-erg/assert-laravel eugene-erg/assert-http eugene-erg/assert-open-api
```

**The same in Symfony:**

```bash
composer require eugene-erg/assert-symfony eugene-erg/assert-http eugene-erg/assert-open-api
```

**Only forms** in either framework: its own package is enough, without the other two.

**An application without a framework**: settings from the environment, services built from their constructors, requests as objects:

```bash
composer require eugene-erg/assert-env eugene-erg/assert-container eugene-erg/assert-http
```

**A client of an API**, in any project: `eugene-erg/assert-http`; the classes can be generated from the API's document by `eugene-erg/assert-open-api`.

The framework packages do not install `assert-http` by themselves: they switch its support on when it is there.

## Rows of a query

With [Preparer](https://github.com/EugeneErg/Preparer), the typed SQL query builder, the same attributes describe a row:

```bash
composer require eugeneerg/preparer-assert
```

```php
final readonly class Account
{
    public function __construct(
        public int $id,
        #[A\Length(min: 1)] public string $name,
        #[A\From('joined_at')] public DateTimeImmutable $joined,
    ) {}
}

$db = new Connection($pdo, mapper: new AssertRowMapper());
$accounts = $db->fetchAll($query, [], Account::class);   // list<Account>, or ValidationException
```

A row that does not fit the class means that the query and the class disagree. You get the names of the fields, not a `TypeError`.

## Something of your own

- A rule: [Custom rules](./custom-rules).
- A framework that has no package here: [Your own framework](./frameworks#your-own-framework).
- A format of bodies, such as CSV: [Other formats](./http#other-formats).
