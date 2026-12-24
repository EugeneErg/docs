# Reading

One request carries any number of **portions**: one record, or one page of a list. Each has a mark of its own, and is answered whole, by the difference, or by "nothing has changed".

## The request

```json
{
  "client": "9fJ2mQ0sWcX1bT7uKyLrEw",
  "since": 19,
  "waiting": [18],
  "reads": {
    "p1": {
      "name": "books",
      "args": { "genre": "sf" },
      "select": {
        "title": true,
        "author": { "select": { "name": true } },
        "reviews": { "args": { "rating": 5 }, "page": { "size": 3 }, "select": { "text": true } }
      },
      "page": { "size": 50 },
      "mark": null
    }
  }
}
```

- `p1` is chosen by the client; the answer comes under it.
- `client`, `since` and `waiting` are for [the outcomes of commands](#outcomes-of-commands).
- The key and the version of a record always come and need not be asked for.
- A value comes only whole: `"price": true`.
- A link needs its `select`; `args` and `page` are as [the schema](./schema) says. `args` left out are `{}`.

**One link twice.** A key of `select` is the name in the answer. When one type needs both three reviews and ten, the client gives a second name and tells the field: `"reviews~2": { "field": "reviews", … }`. One name of one type with another field, arguments, page or `repeat` inside of a portion is `invalid_select`.

**One record by many paths** is one record in the answer, with the fields of all of them.

## Pages

| `page` | |
|---|---|
| `{ "size": 50 }` | the first 50 |
| `{ "size": 50, "after": "c1" }` | up to 50 after `c1` |
| `{ "size": 200, "after": "c1", "until": "c2" }` | up to 200 after `c1` and up to `c2`, with it |

The answer has `end`, the cursor of the last record given, and `more`: whether there are others within the bounds. A cursor is made by the project, and the client keeps it as it is.

## The answer

```json
{
  "outcomes": [{ "seq": 18, "status": "done", "ids": { "tmp_9fQ…": "57" }, "result": null, "topics": ["k3f9"] }],
  "own": "c8x2",
  "reads": {
    "p1": {
      "kind": "full",
      "root": [{ "$": 0 }, { "$": 2 }],
      "refs": [
        { "t": "book", "k": "1", "v": { "title": "Dune", "author": { "$": 1 }, "reviews": { "items": [{ "$": 3 }], "end": "r1", "more": false } } },
        { "t": "author", "k": "7", "v": { "name": "Herbert" } },
        { "t": "book", "k": "2", "v": { "title": "Dune Messiah", "author": { "$": 1 }, "reviews": { "items": [], "end": null, "more": false } } },
        { "t": "review", "k": "31", "v": { "text": "I read it every year." } }
      ],
      "mark": "m1",
      "topics": ["k3f9"],
      "end": "c2",
      "more": false
    }
  }
}
```

`{ "$": 2 }` is "number 2 of `refs`", within one portion of one answer. In `refs` there are:

| Fields | |
|---|---|
| `t`, `k`, `v` | a record, new or changed: `v` takes the place of the old one whole |
| `t`, `k` | a record the client has already, and it has not changed |
| `t`, `k`, `v`, `x` | the same as the first, and the fields named in `x` are hidden from this user |
| `v` | a value without a key that is met more than once |

A link to many without pages is an array of pointers; with pages, `{ "items": [], "end": null, "more": false }`. A record the user may not see is `null`, the same as one that does not exist, and its key is not in the answer.

**Data that looks like a pointer**, an object with a single key of `$` signs, gets one more `$`, and the client takes it away: `{ "$": 1 }` of a project comes as `{ "$$": 1 }`. In requests `$` means nothing.

## The difference

The author was renamed, book 2 has left, book 3 has come:

```json
{
  "kind": "delta",
  "root": [{ "$": 0 }, { "$": 1 }],
  "refs": [
    { "t": "book", "k": "1" },
    { "t": "book", "k": "3", "v": { "title": "Children of Dune", "author": { "$": 2 }, "reviews": { "items": [], "end": null, "more": false } } },
    { "t": "author", "k": "7", "v": { "name": "Frank Herbert" } }
  ],
  "gone": [["book", "2"]],
  "mark": "m2",
  "topics": ["k3f9"],
  "end": "c3",
  "more": false
}
```

- Without `root` the composition and the order are as they were.
- `gone` are the records that are no longer in this portion. It does not mean that they are removed.
- Nothing has changed at all, `topics`, `end` and `more` included: `{ "kind": "same", "mark": "m2" }`.
- The server does not know the mark, or it is of another user, read, arguments or selection: `full`. The page is not among these: moved bounds give a difference.
- A server without a storage of marks always answers `full` with `"mark": null`.

A client keeps the old mark until it has applied the answer with the new one: a lost answer is asked for again by the old mark.

## A tree

Comments, categories, folders: a type linked with itself, of a depth nobody knows. Such a link has `repeat` instead of `select`:

```json
{ "text": true, "replies": { "page": { "size": 10 }, "repeat": 200 } }
```

"Repeat the selection I stand in until 200 records have come by this link." It is a number for the whole tree of the portion, not for a level and not a depth.

- The list of one owner fits whole or not at all: `{ "items": [], "end": null, "more": true }`, on the screen it is "show the replies".
- A record that is opened already is not opened again, so a circle in the data does no harm.
- It works for a link to one too: `"parent": { "repeat": 20 }` is a chain to the root. A chain that was cut ends with `{ "more": true }`, for `null` would mean that there is no parent.

## One record

`$record` is a read every server has, for the types whose records can be found by a key. It passes the same rights:

```json
{ "name": "$record", "args": { "type": "book", "key": "1" }, "select": { "reviews": { "page": { "size": 50, "after": "r3" }, "select": { "text": true } } } }
```

So the next page of a link is asked for, and the replies of one comment. A node of a tree needs both the next page and `repeat`, so the page has a second name: `"replies~2": { "field": "replies", … }`.

## Outcomes of commands

How a command has ended is read as any other data, of the same moment as the rest.

- `since` is the number of the last command the client knows of; `waiting` are the numbers up to it whose outcome is not known yet.
- `outcomes` are the finished commands after `since`, and those of `waiting` that have finished. One that is not there is still at work, or has not come.
- `reads` may be empty: then only the outcomes are asked for.
- `own` is the topic of this client: a [signal](./signals) comes by it when its command has ended.
- A server that does no commands answers `"outcomes": null`; to a guest, or without `client`, the list is empty.

## An error of a portion

```json
{ "kind": "error", "error": { "code": "invalid_args", "detail": "…", "errors": [{ "pointer": "/genre", "code": "type", "detail": "…" }] } }
```

| `code` | |
|---|---|
| `unknown_read`, `unknown_field` | it is not in the schema |
| `invalid_select` | the selection contradicts itself |
| `invalid_args` | the arguments are wrong, `errors` tells where |
| `denied` | not for this user |
| `too_many`, `too_heavy` | more records, or more work, than the server allows. The client splits the request, then halves the page |
| `internal` | the server has failed |
