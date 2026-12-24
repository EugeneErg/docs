# The schema

One JSON file that tells what a server has: types, reads, commands. It is made from the code of the server. From it come the types of TypeScript for a front, a page for people, and the check that a new version of the server does not break an old front.

```json
{
  "protocol": 1,
  "types": {},
  "reads": {},
  "commands": {},
  "limits": { "page": 200, "commands": 100, "retentionDays": 30 },
  "$defs": {}
}
```

Everything may have a `description`, and `"deprecated": true` when it is going to be removed. A reader passes over what it does not know.

## Values

A value is described by [JSON Schema 2020-12](https://json-schema.org/draft/2020-12). It says not only the type but the rules: a length, a range, a pattern. A command may wait for a connection for hours, so a front that knows the rules tells the user of a mistake now, and not when he has gone.

| | |
|---|---|
| string, integer, number, boolean | `{ "type": "string" }` and so on |
| an exact fraction | `{ "type": "string", "format": "decimal" }` |
| a day, a moment | `{ "type": "string", "format": "date" }`, `"date-time"` |
| one of | `{ "enum": ["new", "used"] }` |
| a list, a value | `{ "type": "array", "items": … }`, `{ "$ref": "#/$defs/Money" }` |
| anything | `true` |
| may be null | `{ "type": ["string", "null"] }` |

**It describes what goes over the network**, and not the classes of the server. A key that is an integer in the database is a string here.

**It describes parts, and never a whole record or a whole answer.** What comes is what was selected: the type of an answer is put together by the client from the selection and from the fields below, with the key and the version. So a front gets the types of exactly what it has asked for.

What JSON Schema has no words for, a key, a link, a page, stands beside a schema and not inside of it.

## Types

```json
{
  "book": {
    "key": { "name": "id", "type": "integer" },
    "version": { "name": "revision", "schema": { "type": "integer" } },
    "fields": {
      "title": { "schema": { "type": "string" } },
      "price": { "schema": { "$ref": "#/$defs/Money" } },
      "cost": { "schema": { "type": "string" }, "hidden": true },
      "author": { "one": "author" },
      "editions": { "many": "edition" },
      "reviews": {
        "many": "review",
        "paged": true,
        "args": { "type": "object", "properties": { "rating": { "type": ["integer", "null"], "minimum": 1, "maximum": 5 } }, "additionalProperties": false }
      }
    }
  }
}
```

A field is one of three, and that tells how it is selected:

| | In `select` | In an answer |
|---|---|---|
| `schema` | `true` | the value; a nested one comes whole |
| `one`, a type | `{ "select": … }`; no `args`, no `page` | a record, or null: it may be gone, or not for this user |
| `many`, a type | `{ "select": …, "args": … }`, and `page` if it is `paged` | a list |

- `key` — `integer` or `string`: what the key is for the project. Over the network it is a string.
- `version` — left out when the type has none.
- `hidden` — some users do not see it; the front must be ready for its name in `x`.
- `repeat` is allowed where the link leads to the type it is in, so it is not written.
- `lookup: false` — the records of the type cannot be found by a key, so `$record` does not give them.

## Reads

```json
{
  "books": {
    "returns": "book", "list": true, "paged": true,
    "args": { "type": "object", "properties": { "genre": { "type": ["string", "null"] }, "author": { "type": "string" } }, "additionalProperties": false },
    "keys": { "author": { "keyOf": "author" } }
  },
  "book": {
    "returns": "book",
    "args": { "type": "object", "properties": { "id": { "type": "string" } }, "required": ["id"], "additionalProperties": false },
    "keys": { "id": { "keyOf": "book" } },
    "key": "id"
  }
}
```

- `list`, `paged` — without them the read gives one record or null.
- `key` — the argument that is the key of the record given, so a client that has it already may show it before the answer.
- A read without `args` takes none.

## Commands

```json
{
  "createReview": {
    "args": {
      "type": "object",
      "properties": {
        "id": { "type": "string" },
        "book": { "type": "string" },
        "text": { "type": "string", "minLength": 1, "maxLength": 5000 },
        "photo": { "type": "string" }
      },
      "required": ["id", "book", "text"],
      "additionalProperties": false
    },
    "keys": {
      "id": { "newKey": "review" },
      "book": { "keyOf": "book", "reference": true }
    },
    "files": ["photo"]
  },
  "renameBook": {
    "args": { "type": "object", "properties": { "id": { "type": "string" }, "title": { "type": "string", "maxLength": 200 } }, "required": ["id", "title"], "additionalProperties": false },
    "keys": { "id": { "keyOf": "book" } },
    "replaceable": true,
    "rejects": { "title_taken": "There is such a title already.", "no_book": "The book is gone." }
  },
  "countBooks": { "result": { "type": "integer" } }
}
```

**`keys`** — which arguments are keys, a key or a list of them:

| | What the command does | What the client does |
|---|---|---|
| `keyOf` | changes the record | sends the version it [has seen](./commands#who-has-changed-it) |
| `keyOf` with `reference` | only mentions it | waits only for the command that creates it |
| `newKey` | creates it | makes a [temporary id](./commands#temporary-ids) |
| `newKey` with `fromClient` | creates it | makes the real key, a UUID |

**A key is a string and nothing more**: `{ "type": "string" }`, with no pattern and no format. In its place there may be a temporary id, and a rule written for the real key would refuse it. The server checks the real one.

- `files` — the arguments that are names of files.
- `result` — what it returns; without it, nothing.
- `anyVersion` — suits any version, so nothing is compared.
- `replaceable` — a later one may take its place in the queue.
- `rejects` — *a proposal.* The reasons of the project, by code, with what each means. Those of [the protocol](./commands#the-reasons) are not written.

### Checked twice

A client checks `args` before it puts a command into the queue. The server checks them again and has the last word: its rules may be newer than the front, and some, like "the title is not taken", no schema can say. A rule a client does not know is passed over, and never makes it refuse.

## Limits

`page` — the largest page; `commands` — how many go in one request; `retentionDays` — for how long outcomes are remembered. Others may be added.

## What may be changed

| Change | Does it break a front |
|---|---|
| a new type, field, read or command | no |
| a new argument that may be left out | no |
| a softer rule of an argument | no |
| a new reason in `rejects`: a front has an answer for a code it does not know | no |
| a new value in an `enum` of an answer | **yes** |
| a field that now may be null or hidden | **yes** |
| a stricter rule of an argument, a new required one | **yes** |
| a field, read or command removed or renamed | **yes** |

What gives an answer and what takes arguments go opposite ways: an answer may only narrow, an argument may only widen.

The old is removed in three steps: add the new, mark the old `deprecated`, remove it when `retentionDays` have passed since the last front that uses it. A command of an old front that waited in a queue is then rejected with `unknown_command`, and the user sees what he had written.

## Where it lives

The file `sync.schema.json` is kept in the repository beside the code. CI makes it again and compares: it must not be behind the code, and a change that breaks a front must be made on purpose.

It names fields and commands that are not for everybody, so `GET /schema` gives it in development only, unless the project says otherwise.
