# Storage

The library has no storage of its own, only contracts and tests for them:

| | |
|---|---|
| `StorageInterface` | dialogs, messages, events, invitations |
| `OutboxStorageInterface` | gives messages to those who send them |
| `ForgetInterface` | [deletes](./privacy) what is no longer needed; the engine never calls it |

One class can be all three. States and messages are JSON strings, a storage does not look into them.

## What the engine relies on

- **`atomically()`** is a transaction with a lock of the chat. In PostgreSQL:

  ```sql
  SELECT pg_advisory_xact_lock(hashtextextended(:channel || '|' || :address, 0));
  ```

  When the database gives up because of a conflict, try again inside: an exception that comes out counts as a failure of the event.
- **`countFailure()`** is outside of it: the count must outlive the rollback.
- **`findActive()`** has the last saved dialog first. Order by a number that grows with every change: two changes in one moment are common.
- **`lease()`** gives a message to one worker, and never one that has an earlier unsent message in its chat:

  ```sql
  UPDATE messages SET hidden_until = :until WHERE id = (
      SELECT id FROM messages AS message
      WHERE finished_at IS NULL AND (hidden_until IS NULL OR hidden_until <= :now)
          AND NOT EXISTS (
              SELECT 1 FROM messages AS earlier
              WHERE earlier.finished_at IS NULL AND earlier.position < message.position
                  AND earlier.channel = message.channel AND earlier.address = message.address
          )
      ORDER BY created_at, position LIMIT 1
      FOR UPDATE SKIP LOCKED
  ) RETURNING id;
  ```

- **`takeInvitation()`** gives an invitation to one, though two may ask from two chats, where the lock of a chat does not help: `DELETE … RETURNING *`.

## Checking yours

`StoragePromises` is a trait for PHPUnit with all of it, also with four processes at the same moment (they need `pcntl` and `posix`):

```php
final class DatabaseDialogsTest extends TestCase
{
    use StoragePromises;

    protected function storage(): StorageInterface
    {
        return $this->storage; // the tables are empty before every test
    }

    protected function storageOfAnotherProcess(): StorageInterface
    {
        return new DatabaseDialogs($this->connect()); // a connection of its own
    }

    protected function outbox(): OutboxStorageInterface
    {
        return $this->storage;
    }

    protected function outboxOfAnotherProcess(): OutboxStorageInterface
    {
        return new DatabaseDialogs($this->connect());
    }

    protected function cleaner(): ForgetInterface
    {
        return $this->storage;
    }
}
```

## Two to copy

- [SqliteDialogs](https://github.com/EugeneErg/dialogs/blob/main/examples/telegram-sign-in/src/SqliteDialogs.php) of the example. SQLite has one writer at a time, which is stricter than needed and enough for a small bot.
- [SqlStorage](https://github.com/EugeneErg/dialogs/blob/main/tests/Support/SqlStorage.php) of our own tests: SQLite, PostgreSQL and MySQL 8. The tests of the library run over all three.

## MySQL

It works, with a few things to know:

- **Set `READ COMMITTED`.** With the default isolation level new people who come at the same moment lock each other: under load we lost up to 6 events of 1200, and none with `SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED`. Try again after error 1213 anyway.
- **Lock a chat by `GET_LOCK()`** before the transaction begins, and give it back after it ends. Its name has at most 64 characters: take a hash.
- **Compare ids by `utf8mb4_0900_bin`.** The default collation takes "a" for "A", and `utf8mb4_bin` does not see a space at the end.
- **`lease()` without `RETURNING`:** find a message, then `UPDATE … WHERE id = :id AND (hidden_until IS NULL OR hidden_until <= :now)`. One changed row means it is yours, none means look again. `FOR UPDATE SKIP LOCKED` may lock every row it has sorted, and other workers find nothing.
- **`takeInvitation()`:** `SELECT … FOR UPDATE`, then `DELETE`.
- **Take `LONGTEXT` for states and messages:** `TEXT` ends at 64 KB.

We have not tried MariaDB: its collations have other names.
