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
- [SqlStorage](https://github.com/EugeneErg/dialogs/blob/main/tests/Support/SqlStorage.php) of our own tests: SQLite and PostgreSQL. The tests of the library run over both.

We have not tried MySQL. It needs another lock and has no `RETURNING`.
