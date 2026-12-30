# Files

A photo of a user is two things: the file and the row that speaks of it. The framework keeps them together: both are there, or none. The file comes by pieces and goes on after a break, by [uploads](https://github.com/EugeneErg/uploads).

```php
new UploadsModule(),                     // app.php; or new UploadsModule(new Limits(size: 10 * 1024 * 1024))
```

```
UPLOADS_FOLDER="/srv/shop/files"
```

`php console migrate` makes its table. The files come to `/files`, and only those who have signed in may bring them. Who they are, the `Accounts` of sync tell: `SignInModule` has them, and one of your own must be shared, `$module->share(Accounts::class)`.

## In a command

```php
final readonly class NewTask
{
    public function __construct(
        #[NewKey(TaskView::class)] public string $id,
        public string $title,
        #[File] public ?string $photo = null,
    ) {}
}
```

```php
#[Command('addTask', rejects: ['not_a_photo' => 'A browser does not show such a file.'])]
public function add(NewTask $new, CommandContext $context): void
{
    if ($new->photo !== null) {
        if (!in_array($this->uploads->type($new->photo), FileResponses::IMAGES, true)) {
            throw new Rejected('not_a_photo', 'It is no picture that a browser shows.');
        }

        $this->uploads->keep($new->photo);
    }

    $owner = $context->account->id;
    $context->created($new->id, $this->tasks->add($owner, $new->title, $new->photo));
    $context->changed(TasksTopic::of($owner));
}
```

`$this->uploads` is `EugeneErg\Uploads\Uploads`, and `$new->photo` is the id of the file: keep it in your table, 32 characters.

- **The file is here already.** While it is not, the command waits, and your code is not called.
- **`type()` tells what the file is by its content.** What its sender says of it is not to be believed.
- **`keep()` is a part of the transaction.** When the command is refused, the file is not kept.
- **What nobody has kept in a week** is removed by `php console uploads:forget`: run it every day.

When the row goes, let the file go in the same transaction: `$this->uploads->drop($task->photo)`. It is removed by the same command, not sooner than in an hour, for somebody may be looking at it.

## In the front

```ts
const [photo] = input.files;

sync.run('addTask', { id: sync.newId('task'), title, photo: sync.file(photo) });
```

The name of the file is there at once, so the command is given without waiting, and without a connection too. The file goes by itself, and the command after it. How much is there tells `upload: { sent, size }` of a waiting command in `sync.queue`. More: [the client](https://github.com/EugeneErg/sync-js#files).

## To show it

Only you know who may see it, so it is an address of yours:

```php
$module->route('GET', '/photos/{photo}', ShowPhoto::class, SignedIn::class);
```

```php
public function handle(ServerRequestInterface $request): ResponseInterface
{
    $photo = $this->requests->read($request, PhotoOfTask::class)->photo;

    if (!$this->tasks->hasPhoto(Caller::of($request, Session::class)->owner, $photo)) {
        throw new NoSuchPhoto('There is no such photo.');
    }

    return $this->files->give($request, $photo);          // EugeneErg\Uploads\FileResponses
}
```

`give()` shows images, and lets a browser only save anything else: a page of a stranger opened at your domain would do all that its reader may. For a photo that all may see say `ForEveryone`, and `give($request, $photo, isPublic: true)`.

An `<img>` does not send the token. So a page takes a closed photo by `fetch()` with it, and shows what has come by `URL.createObjectURL()`: see [`photos.ts`](https://github.com/EugeneErg/skeleton/blob/main/front/src/photos.ts) of the skeleton. With [a cookie](./sign-in#a-header-or-a-cookie) a plain `<img>` is enough.

## Video

A video is watched by parts: a browser asks for them by `Range`, and Safari plays nothing without them. `give()` answers that by itself. You only say that a video is to be shown and not saved:

```php
return $this->files->give($request, $video, FileResponses::VIDEOS);          // since uploads 1.1
```

- **A closed video wants [a cookie](./sign-in#a-header-or-a-cookie).** A `<video>` does not send the token, as an `<img>` does not. `fetch()` would bring the whole of it before the first second is seen.
- **Let it come at all.** A file may have 20 MB, and an owner may have 200 MB waiting: `new UploadsModule(new Limits(size: 500 * 1024 * 1024, waitingSize: 1024 * 1024 * 1024))`.
- **A file of any size takes no memory:** it is sent by pieces, a part and a whole one.
- **A process of PHP is busy** while a piece goes to the browser. For a few who watch it is nothing; for many keep the videos where they are given without PHP.
- **Nothing is converted.** What a phone has filmed is given as it is, and a browser may not know its codec.

## Smaller copies

A phone takes photos of several megabytes, and a list of them is too heavy. `SmallerCopies` gives a copy that fits into a square:

```bash
composer require intervention/image
```

```php
$small = $this->copies->of($photo, 400) ?? throw new NoSuchPhoto('There is no such photo.');

return $this->files->give($request, $small);
```

- **It is made when it is asked for first**, 0.2 s for a photo of 12 megapixels. Then it is a file like others, and `uploads:forget` removes it in a week; when it is asked for again, it is made again. So there is nothing to do when the photo goes.
- **To strangers give copies only.** A phone may write into the photo where it was taken, and that may be the home of your user. In a copy there is nothing of it: `of($photo, 1600)` is good for a whole screen.
- **Choose a few sizes yourself**, and do not take a number from the request: each is a work and a file.
- **Ask `canBeOf($photo)` before `keep()`.** It is `false` for what is no image, and for one of more than 50 megapixels: unpacked, such a one takes over 220 MB, and `memory_limit` does not count them.

The copies are WebP, made by `ext-gd`. For ImageMagick, another quality or another limit bind a `Shrinker`:

```php
$module->bind(Shrinker::class, static fn(): Shrinker => new InterventionShrinker(quality: 70, driver: new Driver()));
$module->share(Shrinker::class);
```

## Without sync

Any client of [tus](https://tus.io) brings a file to `/files`. Then your address gets its name, the `name` of its `Upload-Metadata` or the last part of its `Location`:

```php
$file = $this->uploads->ready($user, $name) ?? throw new NoSuchFile('Bring the file first.');

$this->database->transaction(function () use ($file, $user): void {
    $this->uploads->keep($file);
    $this->photos->add($user, $file->id);
});
```

## Another storage

Where the files are is a contract, `Bytes`: write a piece, read, delete. Bind a class of yours to it, and nothing else changes:

```php
$module->bind(Bytes::class, InTheCloud::class);
$module->share(Bytes::class);
```

`UPLOADS_FOLDER` is not needed then. `BytesPromises` of the library holds the tests for it.

## What there is not

- **A way past PHP**, straight into a cloud: every byte goes by your server. It is enough for photos, and is heavy for long videos.
