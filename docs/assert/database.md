# The database

Whether a user exists or an email is taken, the data cannot tell. A rule may ask a database, or any other service, once about all the values of the data.

## In Laravel and Symfony

Both [adapters](./frameworks) have two attributes for [classes](./classes), `#[Exists]` and `#[Unique]`:

::: code-group

```php [Laravel]
use EugeneErg\Assert\Attributes as A;
use EugeneErg\AssertLaravel\Attributes\{Exists, Unique};

final readonly class SavePage
{
    public function __construct(
        #[Unique(Page::class, 'slug', except: new A\Field('id'), with: ['site_id' => new A\Field('siteId')])]
        public string $slug,
        #[Exists('sites')]                                              // sites.id
        public int $siteId,
        #[A\Each(new Exists('tags', with: ['deleted_at' => null]))]
        public array $tags = [],
        public ?int $id = null,                                         // the page being changed, or null
    ) {}
}
```

```php [Symfony]
use EugeneErg\Assert\Attributes as A;
use EugeneErg\AssertSymfony\Attributes\{Exists, Unique};

final readonly class SavePage
{
    public function __construct(
        #[Unique(Page::class, 'slug', except: new A\Field('id'), with: ['site' => new A\Field('siteId')])]
        public string $slug,
        #[Exists(Site::class)]                                          // its id
        public int $siteId,
        #[A\Each(new Exists(Tag::class, with: ['archived' => false]))]
        public array $tags = [],
        public ?int $id = null,                                         // the page being changed, or null
    ) {}
}
```

:::

- **Laravel** takes a table by its name or by its model, and `connection:` for another than theirs.
- **Symfony** takes an entity of Doctrine and its field, or an association for the identifier of what it holds. The filters of Doctrine apply. It needs `AssertBundle`.
- `with:` is what else the row holds, a constant or a `Field` of the same class. `except:` is the row being changed: its own value is not taken.

## One question, and the last

- **One query** for all the values of an attribute: a list of 1 000 lines does not make 1 000 of them. Above 500 values it goes in portions.
- **None** when the rest of the data fails: what is not an int never reaches the database, and a list longer than its `#[Count]` allows neither. Where the attribute stands among the others does not matter.
- **The database compares.** Where it does not tell `Ann@x.com` from `ann@x.com`, the address is taken. A value written otherwise than its row takes a query of its own.

::: warning Keep the unique index
Of two requests at the same moment both may find a value free. The check is for a clear message; the index is for the data.
:::

## A question of your own

`known()` takes a function that is given values and returns those it knows:

```php
$existing = static fn (array $ids): array => $users->existing($ids);   // SELECT id FROM users WHERE id IN (...)

Assert::known(Assert::ref('userId'), $existing, 'be a user');            // userId must be a user
Assert::not(Assert::known(Assert::ref('email'), $emails, 'be taken'));  // email must not be taken
```

- `5` and `"5"` are one value; two strings are the same letter by letter.
- What else tells a value goes `with` it: `with: ['tenant' => Assert::ref('tenantId')]` gives the function arrays of `value` and `tenant`, and takes some of them back.
- As an attribute it is a [`Constraint`](./custom-rules) that returns such a rule.

For another database, `Lookup\Search` does the comparing over two queries of yours, an implementation of `Lookup\Rows`.

## When it is asked at once

The question waits for the rest of the data under `each()`, `any()`, `not()` and the branches of `when()`. Where the answer is needed right away it is asked for each value: in the condition of `when()`, before other rules of a chain, inside a [rule class of your own](./custom-rules#a-rule-subclass), and in the function of `Compiled::closure()`.
