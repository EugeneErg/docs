# Storage

`DialogStorageInterface` keeps dialogs, `OutboxStorageInterface` gives messages to senders. One class can be both; they use the same tables.

| Table | What it has |
|---|---|
| messages | channel, address, id: those handled already, unique |
| dialogs | id, chat, scenario, context, status, question, result, times |
| outgoing | id, chat, dialog, scenario, step, data, reply to, leased until, id in the messenger, done at |

## What the engine relies on

- **`atomically()`** is a transaction with a lock of the chat. In PostgreSQL:

  ```sql
  SELECT pg_advisory_xact_lock(hashtext(:channel || '|' || :address));
  ```

- **`remember()`** is true for one of two requests only:

  ```sql
  INSERT INTO messages (channel, address, id) VALUES (:channel, :address, :id) ON CONFLICT DO NOTHING;
  ```

- **`findActive()`** has the last changed dialog first. Order by a number that grows with every change: two changes in one second are common.
- **`lease()`** gives a message to one worker, and never one that has an earlier unsent message in its chat:

  ```sql
  UPDATE outgoing SET leased_until = :until WHERE id = (
      SELECT id FROM outgoing AS message
      WHERE done_at IS NULL AND (leased_until IS NULL OR leased_until <= :now)
          AND NOT EXISTS (
              SELECT 1 FROM outgoing AS earlier
              WHERE earlier.done_at IS NULL AND earlier.position < message.position
                  AND earlier.channel = message.channel AND earlier.address = message.address
          )
      ORDER BY position LIMIT 1
      FOR UPDATE SKIP LOCKED
  ) RETURNING *;
  ```

## Checking yours

Since 0.2 the library has the tests of what a storage promises, as a trait for PHPUnit:

```php
use EugeneErg\Dialogs\Outbox\OutboxStorageInterface;
use EugeneErg\Dialogs\Storage\DialogStorageInterface;
use EugeneErg\Dialogs\Testing\DialogStoragePromises;
use PHPUnit\Framework\TestCase;

final class DatabaseDialogsTest extends TestCase
{
    use DialogStoragePromises;

    protected function storage(): DialogStorageInterface
    {
        return $this->dialogs; // the tables are empty before every test
    }

    protected function outbox(): OutboxStorageInterface
    {
        return $this->dialogs;
    }
}
```

The lock of a chat it cannot check, as that takes two processes: [the test of the example](https://github.com/EugeneErg/dialogs/blob/main/examples/telegram-sign-in/tests/SignInTest.php) runs eight over the same messages.

## One to copy

[SqliteDialogs](https://github.com/EugeneErg/dialogs/blob/main/examples/telegram-sign-in/src/SqliteDialogs.php) implements both. SQLite has one writer at a time, which is stricter than needed and enough for a small bot; its test runs eight processes over the same messages.

## Cleaning

Messages handled need to be kept for as long as the messenger may repeat them, a few days. Sent messages are needed while their dialog is active: replies find it by them.
