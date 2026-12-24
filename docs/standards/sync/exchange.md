# The exchange

Protocol 1. Two addresses under one path, `/sync` by default:

| | |
|---|---|
| `POST /sync/read` | reads data and the outcomes of commands |
| `POST /sync/commands` | does commands |

A request and an answer are JSON. Every request has the header `Sync-Protocol: 1`. No answer is cached by HTTP. How the server knows who asks is not a part of the standard.

## Reading

A request has any number of **portions**, each under a name of the client:

```json
{
  "reads": {
    "shelf": {
      "name": "books",
      "args": { "genre": "sf" },
      "page": { "size": 2, "after": null },
      "select": {
        "title": true,
        "author": { "select": { "name": true } },
        "reviews": { "args": { "rating": 5 }, "page": { "size": 3 }, "select": { "text": true } }
      },
      "mark": null
    }
  }
}
```

| Field | |
|---|---|
| `name` | the read, or `$record` |
| `args` | its arguments |
| `page` | `size`; `after`, the cursor not to include; `until`, the cursor to end with. Only for a read with pages |
| `select` | what to give: `true` for a field, an object for a link |
| `mark` | what the client has got the last time, see [below](#only-what-has-changed) |

**`$record`** is a read every server has: one record by `{ "type": "book", "key": "7" }`. So a client asks for the next page of a link.

### Links

A link in `select` is an object:

| Field | |
|---|---|
| `select` | what to give of the records behind it |
| `args`, `page` | for a link to many; a page only if the link has pages |
| `field` | the real name of the link, when it is asked for a second time under another name: `"reviews~2": { "field": "reviews", … }` |
| `repeat` | instead of `select`, for a link of a type to itself: the same selection again, so many levels deep |

One name of one type means the same everywhere in a portion: with other arguments it needs a second name.

### The answer

```json
{
  "outcomes": null,
  "reads": {
    "shelf": {
      "kind": "full",
      "root": [{ "$": 0 }, { "$": 1 }],
      "refs": [
        { "t": "book", "k": "1", "v": { "revision": 1, "title": "Dune", "author": { "$": 2 } } },
        { "t": "book", "k": "2", "v": { "revision": 1, "title": "Dune Messiah", "author": { "$": 2 } } },
        { "t": "author", "k": "7", "v": { "name": "Herbert" } }
      ],
      "mark": "kZ0…",
      "topics": ["…"],
      "end": "2",
      "more": true
    }
  }
}
```

- **`refs`** are the records, each once: `t` the type, `k` the key, `v` the fields. `{ "$": 2 }` points at the third of them.
- **`root`** is a pointer, `null`, or a list of pointers. A list has `end`, the cursor of its last record, and `more`.
- **The version** of a record is in `v` even if it was not asked for.
- **A link to many** is a list of pointers; with pages it is `{ "items": […], "end": …, "more": … }`.
- **`x`** names the fields this user may not see: `{ "t": "book", "k": "3", "v": {…}, "x": ["cost"] }`. A record he may not see is `null`, the same as one that does not exist.
- **A tree** cut by `repeat` says so: a list has no items and `more`, a link to one is `{ "more": true }`.
- **A value** met more than once may be sent once, as `{ "v": {…} }` among the `refs`, and pointed at.
- **Data that looks like a pointer**, an object with the only key of `$` signs, gets one more `$`: `{ "$": 1 }` is sent as `{ "$$": 1 }`.

### Only what has changed

An answer has a `mark`. Sent back with the same question, it gives one of:

| `kind` | |
|---|---|
| `same` | nothing has changed; there is only the `mark` |
| `delta` | `refs` with the changed records whole, and `gone`: `[["book", "2"]]`. A record without `v` has not changed and is only pointed at. Without `root` the list or the record is as it was |
| `full` | everything: the server does not remember the mark, or it is of another question or of another user |

A mark is a promise of nothing: a server may forget it at any moment, and may have none (`null`). A client keeps the old one until the answer with the new one has come.

### An error of a portion

Portions fail one by one, the others are answered:

```json
{ "kind": "error", "error": { "code": "invalid_args", "detail": "…", "errors": [{ "pointer": "/genre", "code": "type", "detail": "…" }] } }
```

| `code` | |
|---|---|
| `unknown_read`, `unknown_field` | there is no such thing |
| `invalid_select`, `invalid_args` | it is asked wrongly |
| `denied` | not for this user |
| `too_many`, `too_heavy` | the answer, or the work for it, is beyond the limits of the server |
| `internal` | the server has failed |

## Commands

```json
{
  "client": "9fJ2mQ0sWcX1bT7uKyLrEw",
  "commands": [
    { "seq": 12, "name": "createReview", "args": { "id": "tmp_4hT…", "book": "7", "text": "Good" } },
    { "seq": 13, "name": "renameBook", "args": { "id": "7", "title": "Dune" },
      "seen": [{ "t": "book", "k": "7", "version": 4, "own": [] }] }
  ]
}
```

- **`client`** — 22 to 64 letters, digits, `_` and `-`: 128 random bits, made once.
- **`seq`** — the number of the command, growing. The user, the client and the number are the name of a command: sent again, it is not done again, and the same outcome comes. Another command under a used number is rejected with `seq_reused`.
- **Keys** in `args` are strings.
- **`seen`** — which version of a record the user looked at, and `own`: the numbers of his earlier commands over it that this version does not hold yet. If somebody else has changed the record since, the command is rejected with `conflict`. A command that suits any version is not compared.

### Temporary ids

A record that the server names gets a name of the client first: `tmp_` and random characters. The next commands use it at once, in the same request or in later ones, and the server puts the real key in its place. The outcome of the creation tells it: `"ids": { "tmp_4hT…": "35" }`.

### The answer

```json
{
  "outcomes": [
    { "seq": 12, "status": "done", "ids": { "tmp_4hT…": "35" }, "result": null, "topics": ["…"] },
    { "seq": 13, "status": "rejected", "error": { "code": "conflict", "detail": "…" } }
  ],
  "failed": []
}
```

| | What it means | What the client does |
|---|---|---|
| `done` | it is done, for good | reads again what follows the `topics` |
| `rejected` | it is refused, for good | takes its effect back |
| in `failed` | nothing has happened | sends it again |
| in neither | it waits for a linked one that has failed | sends it again |

Commands are done in their order. One that has failed holds back only those linked with it: over the same records, or over one it was to create.

Codes of a rejection that belong to the protocol: `unknown_command`, `invalid_args`, `denied`, `conflict`, `dependency_failed`, `seq_reused`. All the others are of the project. In `failed`: `unresolved_id`, the command that creates the record has not come yet, and `internal`.

### Outcomes while reading

An answer to commands may be lost. So a request to read tells who asks and what he knows:

```json
{ "client": "9fJ2mQ0sWcX1bT7uKyLrEw", "since": 11, "waiting": [7], "reads": {} }
```

`outcomes` of the answer then holds those after `since` and those of `waiting`, of the same moment as the data. Without `client` there are none.

## A request refused whole

`application/problem+json` of RFC 9457 with a `code`:

| Status | `code` |
|---|---|
| 400 | `protocol_missing`, `protocol_unsupported`, `malformed` |
| 401 | `unauthenticated` |
| 404 | `not_found` |
| 405 | `method_not_allowed` |
| 413 | `too_large` |
