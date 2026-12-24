# The document

::: warning A proposal
Nothing writes or reads this document yet.
:::

What one server has, in one JSON file: its records, reads and commands. It is for those who work without the server itself: a generator of types for a front, a page for people, a test that a front asks for nothing that is not there.

```json
{
  "sync": "0.1",
  "protocol": 1,
  "info": { "title": "Books", "version": "1.4.0" },
  "records": {},
  "reads": {},
  "commands": {},
  "schemas": {}
}
```

| Field | |
|---|---|
| `sync` | the version of this format |
| `protocol` | the version of [the exchange](./exchange) the server speaks |
| `info` | `title`, `version` of the server, and `description` |
| `records`, `reads`, `commands` | by their names |
| `schemas` | the values met more than once |

Everything may have a `description`, in Markdown. Fields that begin with `x-` are of the one who writes them; a reader leaves alone what it does not know.

## Values

A value is described by [JSON Schema 2020-12](https://json-schema.org/draft/2020-12), as OpenAPI 3.1 does. There are tools for it in every language, and it says more than a type: a length, a pattern, a range.

| Kind | Schema |
|---|---|
| string, integer, number, boolean | `{ "type": "string" }` and so on |
| decimal | `{ "type": "string", "format": "decimal" }` |
| date, date-time | `{ "type": "string", "format": "date" }`, `"date-time"` |
| enum | `{ "enum": ["new", "used"] }` |
| list, object | `{ "type": "array", "items": … }`, `{ "type": "object", "properties": …, "required": … }` |
| json | `true`: anything |

A value that may be null says so by its type: `{ "type": ["string", "null"] }`. A value of `schemas` is pointed at: `{ "$ref": "#/schemas/Money" }`.

JSON Schema has no words for a record, its key and a link. For them there are the fields below, and never a keyword of our own inside a schema.

## Records

```json
{
  "book": {
    "key": { "name": "id", "type": "integer" },
    "version": "revision",
    "fields": {
      "title": { "schema": { "type": "string" } },
      "revision": { "schema": { "type": "integer" } },
      "price": { "schema": { "$ref": "#/schemas/Money" } },
      "cost": { "schema": { "type": "string" }, "mayBeHidden": true }
    },
    "links": {
      "author": { "record": "author" },
      "editions": { "record": "edition", "many": true },
      "reviews": {
        "record": "review", "many": true, "paged": true,
        "args": { "type": "object", "properties": { "rating": { "type": ["integer", "null"] } } }
      }
    }
  }
}
```

- **`key`** — its name, and `integer` or `string`. Over the network it is a string either way.
- **`version`** — the name of the field, when there is one.
- **`mayBeHidden`** — some users do not see it; the front must be ready for its name in `x`. *Who* does not see it is told in words: it is decided by the code of the server.
- **A link to one** may always be null: the record may be gone, or not for this user.

## Reads

```json
{
  "books": { "record": "book", "gives": "page", "args": { "type": "object", "properties": { "genre": { "type": ["string", "null"] } } } },
  "book": { "record": "book", "gives": "one", "args": { "type": "object", "properties": { "id": { "type": "string" } }, "required": ["id"] }, "key": "id" },
  "authors": { "record": "author", "gives": "list" }
}
```

- **`gives`** — `one` record or null, a `list`, or a `page`.
- **`key`** — the argument that is the key of the record. A client that has the record already may show it before the answer.
- `$record` is not written: every server has it.

## Commands

```json
{
  "createReview": {
    "description": "Adds a review to a book.",
    "args": {
      "type": "object",
      "properties": { "id": { "type": "string" }, "book": { "type": "string" }, "text": { "type": "string", "maxLength": 5000 } },
      "required": ["id", "book", "text"]
    },
    "keys": {
      "id": { "record": "review", "role": "creates" },
      "book": { "record": "book", "role": "mentions" }
    }
  },
  "renameBook": {
    "args": { "type": "object", "properties": { "id": { "type": "string" }, "title": { "type": "string" } }, "required": ["id", "title"] },
    "keys": { "id": { "record": "book", "role": "changes" } },
    "rejects": { "title_taken": "There is such a title already.", "no_book": "The book is gone." }
  },
  "countBooks": { "result": { "type": "integer" } }
}
```

- **`keys`** — which arguments are keys and what the command does with the record:

  | `role` | |
  |---|---|
  | `creates` | the argument is a temporary id |
  | `creates`, with `"keyFrom": "client"` | the client makes the real key |
  | `changes` | the client sends the version it has seen |
  | `mentions` | only points at it |

  An argument with a list of keys has the same entry. Keys stand only among the arguments themselves, not deeper.
- **`anyVersion`** — `true` for a command that suits any version, like "add one".
- **`result`** — the schema of what it returns; without it, nothing.
- **`rejects`** — the reasons of its own, by code, with what each means. Those [of the protocol](./exchange#the-answer-1) are not written: every command may give them.

## A document is right when

- every `record`, `$ref` and `version` leads to something that is in it;
- a field, a link and a key of one record have different names;
- names of records, fields, links, reads and commands are letters, digits and `_`, and do not begin with a digit;
- `paged` stands only beside `many`, and `args` of a link too;
- every argument of `keys` is among the `args`, as a string or a list of strings, and may be null only if it is not `creates`.

A reader refuses a document that is not, and names the place.

## What breaks a front

| Does not | Does |
|---|---|
| a new record, field, link, read or command | one of them is gone or has another type |
| a new argument that may be left out | a new required one; an argument with stricter rules |
| a value of an answer that could be null and now cannot | one that now may be null, or may be hidden |
| a new reason of a rejection: a front must have an answer for a code it does not know | a reason with another meaning |

Two documents are enough to tell it, so a check in CI can compare the one of the last release with the one of today.

## Where it lives

**It is a file, not an address.** It names fields that some users do not see and commands that are not for all, so a server does not give it to everybody. It is written from the code, kept in the repository, and CI fails when it is behind the code.
