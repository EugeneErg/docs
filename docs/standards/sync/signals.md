# Signals and files

## Signals

A signal carries no data, it only says "read again". So one that is lost, or one too many, breaks nothing, and the rights are checked in one place, by reading.

```json
{ "topics": ["k3f9"] }
```

- Reading names topics: an answer has `topics` of every portion. A command names those it has changed.
- What goes out is not the name but HMAC-SHA256 of it with a secret of the project, the first 128 bits in base64url. Whoever knows it learns only that something has changed.
- A client that has a signal waits for a moment and for a random while, up to half a second, so that a popular topic does not bring everybody at once.

**A change while an answer is on its way.** The client learns topics from the answer, so a signal that came earlier cannot be told to be of this read. It remembers the topics that come while a request is in the air, and reads again if the answer names one of them. It reads again, too, when a subscription to a new topic is confirmed. As a rule that is a short `same`.

**After a break** the client reads everything again, unless the channel confirms that no signal was lost.

By what channel they go is chosen by the project; the client has an adapter for it.

| Channel | |
|---|---|
| [Centrifugo](https://centrifugal.dev/) | the first adapter: WebSocket and SSE, and it can confirm that nothing was lost |
| [Mercure](https://mercure.rocks/) | the next one |
| none | the client reads again every 60 seconds |

## Files

A file goes apart from its command, by [tus 1.0.0](https://tus.io/protocols/resumable-upload): it can go on after a break.

1. The client keeps the file and gives it a name: `file_` and 128 random bits. A command may be given with it at once.
2. With a connection the client begins it by `POST /files`, with the name as `name` in `Upload-Metadata`, and sends the rest by `PATCH`. Small files may come whole with the first request.
3. The command goes after the file is whole. The server finds the file by the user and the name.

**The name begins a file once.** `POST` with a name the user has begun already gives the same file: the same `Location`, and `Upload-Offset` with how much of it is there. So after a break the client has nothing to remember but the name.

**Pieces.** Let a client send less than 1 MB at a time: what stands before a server often takes no more, and gives it only whole requests. After `413` to a piece it sends smaller ones.

A file that is not whole, or is too old, puts the command into `failed` with `file_missing`: the client uploads it again. A file that is not on the device either: the command is rejected with the same code.

One file is for one command. A command that names the same file twice is refused with `invalid_args`.
