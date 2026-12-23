# Storage

The library has no tables. You implement a repository for each way you use; each has two to five methods.

| For | Interface |
|---|---|
| Codes | `Otp\ChallengeRepositoryInterface` |
| OAuth | `OAuth\AuthorizationRepositoryInterface` |
| Bots | `Inbound\InboundRequestRepositoryInterface` |
| Passwords | `Password\PasswordRepositoryInterface`, `Password\AttemptRepositoryInterface` |
| Users | `Identity\IdentityRepositoryInterface` |

## They must be atomic

The limits and the single use hold only if two requests at the same time cannot both pass. Reading a row, deciding in PHP and writing it back lets them. Let the database decide:

```sql
-- ChallengeRepositoryInterface::attempt(): no row means null
UPDATE challenges SET attempts = attempts + 1
WHERE id = :id AND consumed_at IS NULL AND expires_at > :now AND attempts < :max
RETURNING *;

-- consume(): true when one row was changed
UPDATE challenges SET consumed_at = :now WHERE id = :id AND consumed_at IS NULL;

-- AuthorizationRepositoryInterface::take()
DELETE FROM authorizations WHERE state_hash = :hash AND expires_at > :now RETURNING *;

-- IdentityRepositoryInterface::claim(): needs UNIQUE (type, address)
INSERT INTO identities (type, address, user_id, created_at)
VALUES (:type, :address, :user_id, :now) ON CONFLICT DO NOTHING;
```

This is for PostgreSQL and SQLite. MySQL has no `RETURNING`: do the `UPDATE`, look at the number of changed rows, then `SELECT` in the same transaction.

## Counting

`add()` of challenges and of attempts counts the rows of a period and inserts one. Take a lock on the address first, or two requests count the same:

```sql
SELECT pg_advisory_xact_lock(hashtext(:key));
```

## Cleaning

Expired rows are never read again. Delete them by a task once a day, but keep challenges and attempts for as long as they are counted: an hour and 15 minutes by default.

## Checking yours

A repository is easy to write almost right. Since 0.2 the library has the tests of what each one promises, as traits for PHPUnit:

```php
use EugeneErg\Auths\Otp\ChallengeRepositoryInterface;
use EugeneErg\Auths\Testing\ChallengePromises;
use PHPUnit\Framework\TestCase;

final class DatabaseChallengesTest extends TestCase
{
    use ChallengePromises;

    protected function challenges(): ChallengeRepositoryInterface
    {
        return new DatabaseChallenges($this->connection); // the table is empty before every test
    }
}
```

The others are `AuthorizationPromises`, `InboundRequestPromises`, `AttemptPromises`, `PasswordPromises` and `IdentityPromises`. When your tables refer to users, override `userId()` to give one that exists.

Two processes at the same moment they cannot check. Try it by yourself: run the same request in several processes and count how many passed.

## An implementation to look at

The example of Dialogs has [requests of a bot](https://github.com/EugeneErg/dialogs/blob/main/examples/telegram-sign-in/src/SqliteInboundRequests.php) and [identities](https://github.com/EugeneErg/dialogs/blob/main/examples/telegram-sign-in/src/SqliteIdentities.php) in SQLite.
