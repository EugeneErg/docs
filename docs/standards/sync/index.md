# The sync standard

::: warning Draft
It is made from the [specification](https://github.com/EugeneErg/sync/blob/main/docs/specification.md) of eugene-erg/sync. What is only a proposal, or is not done by that server yet, is listed [below](#where-it-stands).
:::

How a front and a server keep the same data. The front chooses what it needs, gets only what has changed, and loses no action of a user made without a connection.

1. **The data converge.** After an answer the client has exactly what the server would give it anew.
2. **A saved command is not lost and is not done twice.** The client learns how it has ended.
3. **What is not described does not go out.**

The standard says what goes between the two sides, and how a server tells what it has. How either side is written, in which language, over which storage, it does not say.

| Page | |
|---|---|
| [Reading](./reading) | what is asked, what is answered, how only the changes are sent |
| [Commands](./commands) | what a user does: once, in order, never over a change of somebody else |
| [Signals and files](./signals) | how a client learns that it is time to read again; how a file goes |
| [The schema](./schema) | the file that tells a front what the server has |

## The words

| Word | |
|---|---|
| Type | the name of a kind of records: `book` |
| Record | one of a type, with a key |
| Value | an object inside of a record without a type and a key, such as a price |
| Read | a named method of the server that gives a list or one record |
| Link | a field behind which records stand: one or many |
| Selection | the fields and links the front has asked for |
| Portion | one record, or one page of a list, with a mark of its own |
| Mark | a string by which the server knows its last answer |
| Command | a named action of a user, with arguments |
| Outcome | how a command has ended: done or rejected |
| Topic | the name of what may change |
| Signal | "the topic has changed, read again" |

## The rules of the whole

JSON in UTF-8 over HTTPS, under one root, `/sync` by default:

| Request | |
|---|---|
| `POST /read` | one or many reads |
| `POST /commands` | sends commands |
| `/files` | uploads files, by the protocol [tus 1.0.0](https://tus.io/protocols/resumable-upload) |
| `GET /schema` | [the schema](./schema); in development only, unless the project says otherwise |

| Header | |
|---|---|
| `Sync-Protocol` | the version, `1`. Required: without it a request is refused before its body is read. A form of another site cannot send it, so it guards a sign-in by a cookie too |
| `Sync-Schema` | the hash of the schema the client is built with |

Who asks, the project finds out by its own means. Answers go with `Cache-Control: no-store`.

- **A key is always a string**: `7` goes as `"7"`. The client turns it back by the schema.
- **An exact fraction, and an integer beyond 2^53**, go as a string.
- **A moment** is ISO 8601 in UTC, a day is `2026-12-24`.
- **`null`** is "there is no value"; a field that is not there was not asked for.
- **An unknown field** of the protocol is passed over by whoever gets it.

The version grows only when something breaks. A server supports the present one and the one before.

## Errors of a whole request

`application/problem+json` of RFC 9457 with a `code`. An error of one read or of one command comes inside of an answer 200 and does not hinder the others.

| HTTP | `code` | What the client does |
|---|---|---|
| 400 | `malformed`, `protocol_missing`, `protocol_unsupported` | does not repeat a read. Splits a pack of commands until the wrong one is found; at the last two, stops: a new version of the front is needed |
| 401 | `unauthenticated` | stops the queue until the user signs in |
| 403 | `forbidden` | stops the queue, the commands stay |
| 413 | `too_large` | splits the pack |
| 429, 503 | `slow_down` | waits for `Retry-After` |
| other 5xx, a lost connection | – | repeats after a growing pause |

## The tests

The [stories](https://github.com/EugeneErg/sync/tree/main/protocol): a request, the answer, how many times the project was called. One set for servers and clients in any language.

## Where it stands

**Proposals**, not agreed yet:

- [the reasons of a rejection](./schema#commands) in the schema.

**The PHP server does not do yet**: the topic `own` in an answer, `Sync-Schema`, `GET /schema` and the schema itself, files, a channel of signals (there is a contract for it), `replaceable`, and the codes `forbidden` and `slow_down`.
