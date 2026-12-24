# Users and rights

Rights are given on the objects of the library, tables, views and columns, so a misspelled column is an error of PHP here too.

```php
use EugeneErg\Preparer\Access\CreateRole;
use EugeneErg\Preparer\Access\CreateUser;
use EugeneErg\Preparer\Access\Grant;
use EugeneErg\Preparer\Access\GrantRole;
use EugeneErg\Preparer\Access\Privilege;
use EugeneErg\Preparer\Access\Role;
use EugeneErg\Preparer\Access\User;
use EugeneErg\Preparer\Secret;

$shop = new Role('docs_shop');
$site = new User('docs_site');
$password = 'Change-me-1';

$db->execute(new CreateRole($shop, ifNotExists: true));
$db->execute(new CreateUser($site, Secret::of($password), ifNotExists: true));

$db->execute(new Grant([Privilege::Select, Privilege::Insert], $orders, [$shop]));
$db->execute(new Grant([Privilege::Update], [$products->price, $products->stock], [$shop]));   // of two columns
$db->execute(new GrantRole([$shop], [$site]));
```

The same in strings: `GRANT SELECT, INSERT ON {$orders} TO docs_shop`, `GRANT UPDATE (price, stock) ON {$products} TO docs_shop`.

A granted role works at once, in both databases; in MySQL alone it would wait for `SET DEFAULT ROLE`.

```php
use EugeneErg\Preparer\Access\DropUser;
use EugeneErg\Preparer\Access\Revoke;

$db->execute(new Revoke([Privilege::Insert], $orders, [$shop]));
$db->execute(new Revoke([Privilege::Select], $orders, [$shop]));
$db->execute(new Revoke([Privilege::Update], [$products->price, $products->stock], [$shop]));
$db->execute(new DropUser([$site, $shop]));
```

`AlterUser`, `RenameUser`, `RevokeRole`, `ChangeOwner` are there as well.

## Where the same words differ

| | PostgreSQL | MySQL |
|---|---|---|
| "all tables of a schema" | those there are now | and the future ones |
| forbid to sign in | `NOLOGIN` | `ACCOUNT LOCK` |

So it is said which is meant: `TablesOf::existing('shop')` or `TablesOf::always('shop', $owner)`. What a database cannot do, such as `TRUNCATE` as a right in MySQL, is refused.

## Passwords

A password is a `Secret`. It goes to the database, and is `'***'` wherever a query is printed: in `printable()`, in the message of an exception. Other values are hidden the same way:

```php
use EugeneErg\Preparer\Source\Rows;
use EugeneErg\Preparer\Sql;

$query = (new Rows())->from($orders)->where($orders->id->equals(1))->update($orders, ['note' => Sql::secret('4111 1111 1111 1111')]);

$db->compile($query)->printable();
```
```sql [PostgreSQL]
UPDATE "orders" AS "t1"
SET "note" = '***'
WHERE "t1"."id" = 1
```

More: [access.md](https://github.com/EugeneErg/Preparer/blob/master/docs/access.md) (in Russian).
