# JSON, arrays and other types

Some types are native in one database only. The column is made of what the other one has, with a check, and in queries it means the same.

```php
use EugeneErg\Preparer\Ddl\CreateTable;
use EugeneErg\Preparer\Query\InsertQuery;
use EugeneErg\Preparer\Query\SelectQuery;
use EugeneErg\Preparer\Source\Rows;
use EugeneErg\Preparer\Range;
use EugeneErg\Preparer\Schema\Column;
use EugeneErg\Preparer\Source\Table;
use EugeneErg\Preparer\Source\Values;
use EugeneErg\Preparer\Sql;

$rooms = new Table('rooms', columns: [
    'id' => Column::integer()->identity()->primaryKey(),
    'options' => Column::json(['beds' => Column::integer(), 'view' => Column::json(['sea' => Column::boolean()])]),
    'tags' => Column::array(Column::varchar(20)),
    'busy' => Column::range(Column::date()),
    'about' => Column::text(),
]);
$db->execute(new CreateTable($rooms));

$day = static fn (string $date): DateTimeImmutable => new DateTimeImmutable($date);

$db->execute(new InsertQuery($rooms, new Values(
    [
        'options' => Sql::json(['beds' => 2, 'view' => ['sea' => true]]),
        'tags' => ['quiet', 'large'],
        'busy' => Range::of($day('2026-07-01'), $day('2026-07-10')),
        'about' => 'A quiet room with a view of the sea',
    ],
    [
        'options' => Sql::json(['beds' => 1, 'view' => ['sea' => false]]),
        'tags' => ['small'],
        'busy' => Range::of($day('2026-07-05'), $day('2026-07-07')),
        'about' => 'A small room over the kitchen',
    ],
)));
```

## Enums of PHP

A column may have the cases of an enum. They are written into a query and come back as they are in PHP:

```php
enum Mood: string
{
    case Calm = 'calm';
    case Loud = 'loud';
}

$guests = new Table('guests', columns: [
    'id' => Column::integer()->primaryKey(),
    'mood' => Column::enum(Mood::class)->default(Mood::Calm),
]);
$db->execute(new CreateTable($guests));
$db->execute(new InsertQuery($guests, new Values(['id' => 1, 'mood' => Mood::Loud], ['id' => 2, 'mood' => Mood::Calm])));

$query = new SelectQuery(['id' => $guests->id, 'mood' => $guests->mood], (new Rows())->from($guests)->where($guests->mood->equals(Mood::Loud)));

echo $db->fetchOne($query)['mood']->name;
```
```text
Loud
```

- `Column::enum(Mood::class)` is `ENUM` of the database: it holds nothing else, and sorts in the order of the cases.
- `Column::integer()->cases(Level::class)` is an ordinary column, whose values are cases. An enum of numbers is kept so.
- A case of another enum is an error, and so is a text from the database that is no case: it is not turned into something silently.

## JSON

What JSON holds is described as columns are, and read as they are:

::: code-group

```php [Objects]
$rows = (new Rows())->from($rooms)
    ->where($rooms->options->view->sea);

$query = new SelectQuery(['id' => $rooms->id, 'beds' => $rooms->options->beds], $rows);
```

```php [A string]
$query = Sql::select("
    SELECT r.id, r.options.beds
    FROM {$rooms} r
    WHERE r.options.view.sea
");
```

:::

```json
[
  {"id":1,"beds":2}
]
```

A member that is not there is NULL, one of another kind fails. The description says how JSON is read; what is written is not checked.

A list of JSON is an array: one element is taken by its number, from 1, or all of them are made rows.

```php
use EugeneErg\Preparer\Source\Unnest;

$carts = new Table('carts', columns: [
    'id' => Column::integer()->primaryKey(),
    'data' => Column::json(['items' => Column::array(Column::json(['name' => Column::text(), 'price' => Column::integer()]))]),
]);
$db->execute(new CreateTable($carts));
$db->execute((new Rows())->insert($carts, [
    'id' => 1,
    'data' => Sql::json(['items' => [['name' => 'Tea', 'price' => 5], ['name' => 'Cup', 'price' => 7]]]),
]));
```

::: code-group

```php [Objects]
$item = Unnest::of($carts->data->items);

$query = (new Rows())->from($carts)->from($item)->select([
    'name' => $item->value()->name,
    'price' => $item->value()->price,
    'first' => $carts->data->items->at(1)->name,
]);
```

```php [A string]
$query = Sql::select("
    SELECT i.name, i.price, c.data.items[1].name AS first
    FROM {$carts} c, UNNEST(c.data.items) AS i
");
```

:::

```json
[
  {"name":"Tea","price":5,"first":"Tea"},
  {"name":"Cup","price":7,"first":"Tea"}
]
```

## Whether JSON has another in it

```php
$query = (new Rows())->from($carts)
    ->where($carts->data->contains(['items' => [['name' => 'Cup']]]))
    ->select(['id' => $carts->id]);
```

In a string:

```php
$query = Sql::select("
    SELECT id FROM {$carts} WHERE data @> CAST('{\"items\": [{\"name\": \"Cup\"}]}' AS json)
");
```

```json
[
  {"id":1}
]
```

Members that are not named do not matter, neither does the place in a list. The answers are PostgreSQL's in both databases.

## Change a part of JSON

`merge()` names what changes. All the rest stays as it was:

::: code-group

```php [Objects]
$change = (new Rows())->from($carts)->update($carts, [
    'data' => $carts->data->merge(['items' => [1 => ['price' => 6]]]),
]);
```

```php [A string]
$change = Sql::update("UPDATE {$carts} SET data.items[1].price = 6");
```

:::

```php
$db->execute($change);

$query = (new Rows())->from($carts)->select([
    'name' => $carts->data->items->at(1)->name,
    'price' => $carts->data->items->at(1)->price,
]);
```
```json
[
  {"name":"Tea","price":6}
]
```

- An array goes inside; `Sql::json([…])` and a list, `['a', 'b']`, are written whole.
- `[1 => …]` is the first element. Which one may be counted, `"{$carts->id}" => ['price' => 6]`, in a string `data.items[id].price`.
- A member that is not there is added, an element that is not there is an error. So are a name that is not described and a value of another kind.

## Take away, count, go through

```php
$prices = Sql::json(['tea' => 5, 'milk' => 2, 'old' => null]);

$query = (new Rows())->from($carts)->select([
    'left' => $prices->remove('old')->remove('milk'),
    'items' => $carts->data->get('items')->length(),
    'keys' => $prices->keys(),
    'whole' => $prices->stripNulls(),
]);
```
```json
[
  {"left":"{\"tea\": 5}","items":2,"keys":["old","tea","milk"],"whole":"{\"tea\": 5, \"milk\": 2}"}
]
```

- `remove('to', 'zip')` goes inside, `remove('items', 0)` takes an element, from 0. What is not there changes nothing. In a string it is `JSON_REMOVE(data, '$.to.zip')`.
- `length()` is `JSON_ARRAY_LENGTH(…)`, `keys()` is `JSON_KEYS(…)`, `stripNulls()` is `JSON_STRIP_NULLS(…)`.
- `length()` of what is no list and `keys()` of what is no object fail in both databases.

When the names are not known beforehand, the members are made rows:

::: code-group

```php [Objects]
$item = Unnest::members($carts->data->get('items', 0));

$query = (new Rows())->from($carts)->from($item)
    ->orderBy($item->key())
    ->select(['key' => $item->key(), 'value' => $item->value()]);
```

```php [A string]
$query = Sql::select("
    SELECT i.key, i.value
    FROM {$carts} c, JSON_EACH(c.data -> 'items' -> 0) AS i
    ORDER BY i.key
");
```

:::

```json
[
  {"key":"name","value":"\"Tea\""},
  {"key":"price","value":"6"}
]
```

## JSON that is not described

A member is said where it is read, `$rooms->options->column('floor', Column::integer())`. The name may come from the row, a language of the user for one:

```php
$titles = new Table('titles', columns: ['lang' => Column::varchar(2), 'texts' => Column::json()]);
$db->execute(new CreateTable($titles));
$db->execute((new Rows())->insert($titles, ['lang' => 'de', 'texts' => Sql::json(['en' => 'Tea', 'de' => 'Tee'])]));

$query = (new Rows())->from($titles)->select(['title' => $titles->texts->column($titles->lang, Column::text())]);
```
```json
[
  {"title":"Tee"}
]
```

In a string a part of JSON is taken by an arrow, `texts -> lang`, `texts -> ('title_' || lang)`; it is JSON still. The functions of the standard are there as well: `$rooms->options->path('beds')->value(SqlType::Integer)` is `JSON_VALUE(options, '$.beds' RETURNING integer ERROR ON ERROR)`.

## JSON of rows

JSON can be made of rows. An order with its items as one row:

```php
$q = (new Rows())->from($orders)->where($orders->id->equals(1));
$lines = $q->correlate($items, $items->order_id->equals($orders->id));

$query = new SelectQuery([
    'id' => $orders->id,
    'items' => $lines->jsonArrayAgg(Sql::jsonObject(['product' => $items->product_id, 'quantity' => $items->quantity]), [$items->product_id]),
], $q);
```

## Arrays

An array is a list in PHP, both ways. Elements are counted from 1:

```php
$rows = (new Rows())->from($rooms)
    ->where($rooms->tags->has('quiet'));

$query = new SelectQuery(['id' => $rooms->id, 'tags' => $rooms->tags, 'first' => $rooms->tags->at(1), 'n' => $rooms->tags->count()], $rows);
```
```json
[
  {"id":1,"tags":["quiet","large"],"first":"quiet","n":2}
]
```

`contains()`, `overlaps()`, `concat()`, `trim()`; `Unnest::of($rooms->tags)` in `from()` makes a row of each element. More: [arrays.md](https://github.com/EugeneErg/Preparer/blob/master/docs/arrays.md) (in Russian).

## Ranges

What is free between two dates is one condition:

```php
$wanted = Range::of(new DateTimeImmutable('2026-07-07'), new DateTimeImmutable('2026-07-09'));

$query = new SelectQuery(['id' => $rooms->id], (new Rows())->from($rooms)->where($rooms->busy->overlaps($wanted)->not()));
```
```json
[
  {"id":2}
]
```

`contains()`, `within()`, `before()`, `after()`, `adjacent()`, `lower()`, `upper()`, `union()`, `intersect()`, `minus()`. Ranges are of numbers, dates and times; `multirange()` holds several.

## Search in texts

```php
use EugeneErg\Preparer\Ddl\CreateIndex;

$db->execute(new CreateIndex('rooms_about', $rooms, [$rooms->about], fulltext: true));

$rows = (new Rows())->from($rooms)
    ->where($rooms->about->search('room -kitchen'));

$query = new SelectQuery(['id' => $rooms->id], $rows);
```
```json
[
  {"id":1}
]
```

Words in any order, a phrase in `"double quotes"`, `-without`, `this or that`. In PostgreSQL a second argument is the language, with the forms of its words. `Sql::search([$posts->title, $posts->body], '…')` searches several columns as one.

## Intervals

`Column::months()` and `Column::duration()` are the two kinds of the standard, `Column::interval()` holds both; all are `DateInterval` in PHP. A month has no length in days, so what depends on the date is not guessed: "is a month longer than 30 days" is NULL.

## Others

| | |
|---|---|
| `Column::inet()`, `Column::cidr()` | addresses: `->within('10.0.0.0/8')`, `->network()` |
| `Column::set(['a', 'b'])` | a set of named values: `->has('a')`, `->with('b')`; a list in PHP |
| `Column::geometry('Point', 4326)`, `Column::point()`, `circle()`… | figures: `->distance()`, `->contains()`; PostGIS for `geometry` in PostgreSQL |
| `Column::bytes()` | bytes, a string in PHP; by hand `Sql::bytes($body)` |

Each has a page in [the documentation of the package](https://github.com/EugeneErg/Preparer/tree/master/docs) (in Russian).
