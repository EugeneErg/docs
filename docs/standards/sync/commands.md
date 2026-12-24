# Commands

A command is known by three things: the user, the client and the number. Sent again, it is not done again, and the same outcome comes.

## The request

```json
{
  "client": "9fJ2mQ0sWcX1bT7uKyLrEw",
  "commands": [
    { "seq": 18, "name": "createBook", "args": { "id": "tmp_9fQ…", "title": "Dune", "author": "7" } },
    { "seq": 19, "name": "renameBook", "args": { "id": "tmp_9fQ…", "title": "Dune, 1965" },
      "seen": [{ "t": "book", "k": "tmp_9fQ…", "version": null, "own": [18] }] }
  ]
}
```

- `client` — 128 random bits, made once for a storage of a device: 22 to 64 letters, digits, `_` and `-`.
- `seq` — an integer that grows; gaps are allowed.
- `seen` — which versions of the records the user saw. The client fills it by itself for the keys among the arguments, when the type has a version.
- **A saved command never changes.** A temporary id stays in it even when the real one is known, or the repeat would differ from the first sending. Another command under a used number is rejected with `seq_reused`.

## The answer

```json
{
  "outcomes": [
    { "seq": 18, "status": "done", "ids": { "tmp_9fQ…": "57" }, "result": null, "topics": ["k3f9"] },
    { "seq": 19, "status": "rejected", "error": { "code": "title_taken", "detail": "There is such a title already.", "errors": [{ "pointer": "/title", "code": "unique", "detail": "It is taken." }] } }
  ],
  "failed": [{ "seq": 20, "error": { "code": "internal", "detail": "…" } }]
}
```

| | What it means | What the client does |
|---|---|---|
| `done` | it is done, for good | reads again the portions that follow its `topics` |
| `rejected` | it is refused, for good | takes its effect back and tells the user |
| in `failed` | nothing is saved | sends it again after a growing pause |
| in neither | it is at work, or waits for a linked one | the same |

`outcomes` are those of [reading](./reading#outcomes-of-commands), given at once. If this answer is lost, they come there.

## The reasons

| `code` of a rejection | |
|---|---|
| `unknown_command` | there is no such command: the front is older than the server |
| `invalid_args` | the arguments are wrong, `errors` tells where |
| `denied` | not for this user |
| `conflict` | somebody else has changed the record since the user saw it |
| `dependency_failed` | the record it needs was never created |
| `seq_reused` | another command had this number |
| any other | of the project |

In `failed`: `internal`; `unresolved_id`, the command that creates the record has not come yet; `file_missing`, the [file](./signals#files) is not there.

## Temporary ids

A record the server names itself is named by the client first: `tmp_` and 128 random bits. The next commands use it at once, in the same request or later, and the server puts the real key in its place *before* it checks the arguments. The pair comes in `ids`.

A project whose keys are UUIDs lets the client make the real key. Then there are no temporary ids, and a key that is taken is rejected by the project.

## Who has changed it

The user saw version 3 of a record and gave it commands 17 and 18, whose results that version does not hold yet. The client sends `"version": 3, "own": [17, 18]`, and the server follows the chain: from 3 through what 17 and 18 have done to the present version. If a stranger is in it, or it does not end at the present version, the command is rejected with `conflict` and is not even called.

- The version was never seen, `null` with no own commands: there is nothing to compare, the command is done.
- A command that suits any version, like "add one", is not compared: [the schema](./schema#commands) says so.

## The order

Commands go in the order of their numbers. One that has failed holds back only those linked with it.

**Linked** are two commands with one key of one type among their arguments. A key that is only mentioned links with nothing but the command that creates the record. A link goes on through a chain. Commands without keys are linked if they have one name. A temporary id and its real key are one key.

The client holds to the same rule: while an earlier one waits for its repeat, the linked ones wait too.

**Replaceable.** A card was dragged 300 times without a connection, and only the last place matters. When the last command linked with a new one has the same name and the same keys and was never sent, the new one takes its place, under its own number. It is for commands whose last value undoes the previous ones, and [the schema](./schema#commands) names them.

## For how long

The server remembers outcomes for a time told by [the schema](./schema#limits), 30 days by default. A command first sent earlier than that and never answered is not repeated: nobody knows whether it was done, and the client says so to the user.
