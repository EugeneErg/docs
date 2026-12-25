# The check

```bash
php console check
```
```
The application is put together right.
```

It goes through the modules and looks whether everything named can be made, without making it. No database, no settings and no network are needed, and the exit code is `1` when something is wrong: put it first in your CI.

| A mistake | What is told |
|---|---|
| No class stands for an interface | `App\Tasks\Tasks: It cannot be built: say which class stands for it. (needed by App\Tasks\AddByHook, as tasks)` |
| Two modules bind one class | `Both CatalogModule and MarketModule tell how to make it: leave it to one of them.` |
| A service takes an inner class of another module | `Its Offers takes Names, which CatalogModule does not share.` |
| A module takes from one it does not name | `… but does not say uses(CatalogModule).` |
| Modules use each other | `The modules use each other in a circle: CatalogModule → MarketModule → CatalogModule.` |
| Two routes for the same requests, two commands or two jobs of one name | both are named |
| A class asks for the container | it is told to name what it needs |

The same in the code, for a test:

```php
$report = (require 'app.php')->check();

self::assertSame([], array_map(static fn(Problem $problem): string => $problem->text(), $report->problems));
```

`php console check --settings` looks at [the values of the environment](./settings) too: that one is for the server.

## What it does not see

- That a method does what it says: that is for [tests](./testing).
- That a class calls a static method of another module, or makes its class by `new`: [Borders](./modules#borders).
- That the tables are as the code thinks: `php console migrate:status` tells which migrations are not done.
