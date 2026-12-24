# The sync standard

::: warning Draft
The exchange, protocol 1, is what [eugene-erg/sync](https://github.com/EugeneErg/sync) does and its tests hold. [The document](./document) is a proposal: nothing writes or reads it yet. What is not decided is listed [below](#not-decided).
:::

How a front and a server keep the same data. The front chooses what it needs, gets only what has changed since the last time, and does commands which are done once, however often they are sent.

The standard says what goes between the two and how a server is described. It does not say how either is written: any language, any storage, any framework.

| Part | What it says | Its version |
|---|---|---|
| [The exchange](./exchange) | requests and answers | the header `Sync-Protocol: 1` |
| [The document](./document) | what one server has: its records, reads and commands | the field `sync` of the document |

They are versioned apart: a new way to describe a server does not change a word of what goes over the network.

## The words

**Record** — a thing with a type and a key: `book` 7. One record is one, by whatever path it is found.

**Key** — an integer or a string of the server. In the exchange it is always a string: `"7"`.

**Field** — a value of a record. It is sent when it is asked for.

**Link** — a field behind which other records stand: one (`author` of a book) or many (`reviews` of a book), with pages or without.

**Version** — a field that changes whenever the record does. A record may have none; then nobody notices that two people have changed it at once.

**Value** — a part of a record without a key, such as a price. It is sent whole.

**Read** — a place where a request for data begins: `books`. It has a name, arguments, and gives one record, a list or a page.

**Command** — what the front asks to do: `renameBook`. It is done or rejected, and that is its *outcome*.

**Topic** — a name for something that changes, unreadable for the client. An answer says which topics it follows, an outcome says which have changed.

**Client** — one copy of the front: a tab, an application on a phone. It makes a random name for itself, and numbers its commands.

## The values

| Kind | In JSON |
|---|---|
| string | a string |
| integer | a number, not beyond ±9 007 199 254 740 991: a client in JavaScript would lose the rest |
| number | a number |
| decimal | a string, `"12.50"`: no digit is lost |
| boolean | `true`, `false` |
| date | `"2026-12-24"` |
| date-time | `"2026-12-24T08:00:00Z"`, in UTC, with a fraction of a second when there is one |
| enum | one of its values |
| list, object | an array, an object of the kinds above |
| json | anything the project keeps and the protocol does not look into |

## What an implementation must pass

The [stories](https://github.com/EugeneErg/sync/tree/main/protocol) are the tests of the exchange, one set for every language: a request, the answer, and how many times the project was called. A server passes them by giving their small world of books; a client, by applying the answers. Where this text and a story differ, one of them is a mistake: tell us.

## Not decided

- **How a changed topic reaches a client**: a socket, server-sent events, a push. The exchange only names the topics, and a client without them reads again by time.
- **Reasons of a rejection in the document.** Are they [declared by the command](./document#commands), so that a front can be checked to know each of them?
- **The names** in the document: they are easy to change now, and hard later.
