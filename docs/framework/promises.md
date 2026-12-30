# What is promised

::: warning Before 1.0
A minor version may change anything here, and its description says what to do. From 1.0 only a major version may.
:::

| | Promised | Not promised |
|---|---|---|
| **Classes** | those without `@internal`: their public methods and the names of the parameters | those with `@internal` |
| **[Ready modules](./modules#ready-modules)** | the parameters of their constructors, what they share, what gives way to your binding | the classes they bind by default |
| **[Settings](./settings)** | the names of the variables and their meaning | the classes that read them |
| **[Commands](./console#commands-of-the-framework)** | their names, options and exit codes | their words: they are for people |
| **Addresses** | `/sync`, `/files`, `/sign-in`, `/sign-in/code`, `/sign-out`, `/health` and what goes through them; the format of the errors; the header `X-Request-Id` | |
| **Data** | a new version brings a migration for its tables, and understands what the old one has written | the columns: ask the services, do not read these tables |
| **Texts** | | those of the log and of `check` |

## How to see that you count on too much

PHPStan tells when your code takes a class that is `@internal`, once it is asked to:

```yaml
# phpstan.neon
parameters:
    featureToggles:
        internalTag: true
```
```
Instantiation of internal class EugeneErg\Framework\Jobs\JobTables.
```

## Definition is for calling

`Definition` is an interface, but only the framework implements it. It gets new methods in any version, so do not write one of your own: a test of a module takes the whole application, [and that is quick](./testing).

## What the libraries promise

The framework gives you their classes as they are: `ForEveryone` of the router, `Read` of sync, `Connection` of preparer. Each library has a version of its own, and while it is below 1.0, its minor version may change them. The router, jobs, uploads, sessions and sync with its client have come to 1.0.
