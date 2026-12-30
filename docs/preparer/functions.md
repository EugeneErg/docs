# Functions

A function is a method of a value, and a value has the methods of its type: a number has no `lower()`. Each means the same in PostgreSQL and in MySQL. Where a database counts otherwise, it is made to give the common answer; where that cannot be, the function is refused and does not give another answer in silence.

```php
use EugeneErg\Preparer\Query\SelectQuery;
use EugeneErg\Preparer\Source\Rows;
use EugeneErg\Preparer\Sql;

$query = new SelectQuery([
    'name' => $products->name->upper(),
    'third' => $products->price->divide(3)->round(2),
    'note' => Sql::case()->when($products->stock->equals(0), 'sold out')->else('in stock'),
], (new Rows())->from($products)->orderBy($products->id));
```
```json
[
  {"name":"TEA","third":"1.50","note":"in stock"},
  {"name":"COFFEE","third":"3.00","note":"in stock"},
  {"name":"CUP","third":"4.00","note":"sold out"}
]
```

## Numbers

| Objects | A string |
|---|---|
| `->plus()`, `->minus()`, `->times()`, `->divide()`, `->mod()` | `+`, `-`, `*`, `/`, `MOD(a, b)` |
| `->round(2)`, `->floor(2)`, `->ceil(2)`, `->truncate(2)` | `ROUND(x, 2)`, `FLOOR(x, 2)`, `CEIL(x, 2)`, `TRUNC(x, 2)` |
| `->abs()`, `->sign()`, `->power(2)`, `->sqrt()`, `->root(3)` | `ABS`, `SIGN`, `POWER(x, 2)`, `SQRT`, `ROOT(x, 3)` |
| `->ln()`, `->log(10)`, `->exp()` | `LN(x)`, `LOG(10, x)`, `EXP(x)` |
| `->widthBucket(0, 100, 5)` | `WIDTH_BUCKET(x, 0, 100, 5)`: 45 is in the 3rd of 5 equal parts |
| `->gcd($b)`, `->lcm($b)`, `->factorial()`, `Sql::pi()` | `GCD(a, b)`, `LCM(a, b)`, `FACTORIAL(n)`, `PI()` |
| `->bitCount()`, `->toHex()` | `BIT_COUNT(n)`, `TO_HEX(n)` |
| `->degrees()->sin()`, `->radians()->cos()`, `->asin()->toDegrees()` | `SIN(RADIANS(x))`, `COS(x)`, `DEGREES(ASIN(x))` |

- A quotient is exact, also of two whole numbers: 1 / 3 is 0.333…, not 0. By zero it fails in both databases. Where NULL is wanted: `$a->divide($b->nullIf(0))`.
- Halves are rounded away from zero.
- An angle says its unit first, `degrees()` or `radians()`: the two are not mixed up.

## Texts

| Objects | A string |
|---|---|
| `->length()`, `->lower()`, `->upper()`, `->reverse()` | `CHAR_LENGTH(s)`, `LOWER`, `UPPER`, `REVERSE` |
| `->concat($b, '!')` | `s \|\| b \|\| '!'` |
| `->substring(2, 3)`, `->left(3)`, `->right(3)` | `SUBSTRING(s FROM 2 FOR 3)`, `LEFT`, `RIGHT` |
| `->trim()`, `->padLeft(5, '0')`, `->replace('a', 'b')`, `->position('a')` | `TRIM(s)`, `LPAD(s, 5, '0')`, `REPLACE`, `POSITION('a' IN s)` |
| `->matches('^a\\d')`, `->replaceMatches('a(\\d)', '<$1>')`, `->firstMatch('\\d+')` | `s LIKE_REGEX '^a\d'`, `TRANSLATE_REGEX(…)`, `SUBSTRING_REGEX(…)` |
| `->splitPart('@', 2)`, `->overlay('***', 5, 3)`, `->repeat(3)` | `SPLIT_PART(s, '@', 2)`, `OVERLAY(s PLACING '***' FROM 5 FOR 3)`, `REPEAT(s, 3)` |
| `->split(',')`, `$array->toString(', ')` | `STRING_TO_ARRAY(s, ',')`, `ARRAY_TO_STRING(a, ', ')` |
| `Sql::concatWs(' ', $a, $b)` | `CONCAT_WS(' ', a, b)`: NULLs are left out |
| `->translate('+ ()', '')`, `->initcap()` | `TRANSLATE(s, '+ ()', '')`, `INITCAP(s)` |
| `->encode(Encoding::Hex)`, `->decode(Encoding::Base64)`, `->octetLength()` | `ENCODE(s, 'hex')`, `DECODE(s, 'base64')`, `OCTET_LENGTH(s)` |
| `->ascii()`, `Sql::chr(1046)` | `ASCII(s)`, `CHR(1046)`: codes of Unicode |
| `->md5()`, `->sha2(256)` | `MD5(s)`, `SHA2(s, 256)` |
| `->collate(Language::Swedish)` | `s COLLATE sv` |

```php
$query = (new Rows())->from($users)->orderBy($users->id)->select([
    'login' => $users->email->splitPart('@', 1),
    'hidden' => $users->email->overlay('***', 2, 2),
    'card' => Sql::concatWs(', ', $users->name->upper(), $users->email->splitPart('@', 2)),
]);
```
```json
[
  {"login":"ann","hidden":"a***@example.com","card":"ANN, example.com"},
  {"login":"bob","hidden":"b***@example.com","card":"BOB, example.com"},
  {"login":"eve","hidden":"e***@example.com","card":"EVE, example.com"}
]
```

`collate()` compares and orders by the rules of a language, the same in both databases:

```php
use EugeneErg\Preparer\Enum\Language;
use EugeneErg\Preparer\Source\Values;

$letters = new Values(['s' => 'Ö'], ['s' => 'Z'], ['s' => 'A']);
$letter = $letters->getString('s');

$query = (new Rows())->from($letters)->orderBy($letter->collate(Language::Swedish))->select(['s' => $letter]);
```
```json
[
  {"s":"A"},
  {"s":"Z"},
  {"s":"Ö"}
]
```

## Any value

| Objects | A string |
|---|---|
| `->coalesce('-')`, `->nullIf('')` | `COALESCE(x, '-')`, `NULLIF(x, '')` |
| `Sql::greatest($a, $b)`, `Sql::least($a, $b)` | `GREATEST(a, b)`, `LEAST(a, b)`: NULLs are skipped |
| `Sql::case()->when($condition, 'a')->else('b')` | `CASE WHEN … THEN 'a' ELSE 'b' END` |
| `->to(Column::integer())`, `->toString()` | `CAST(x AS integer)`, `CAST(x AS text)` |
| `Sql::currentUser()` | `CURRENT_USER`: `anna` in PostgreSQL, `anna@localhost` in MySQL |
| `Sql::random()`, `Sql::randomUuid()`, `Sql::uuidV7()` | `RANDOM()`, `GEN_RANDOM_UUID()`, `UUIDV7()` |

A cast of what is no value of the type fails in both databases. MySQL alone would make 12 of `'12abc'`.

## Dates

| Objects | A string |
|---|---|
| `Sql::now()`, `Sql::currentDate()` | `CURRENT_TIMESTAMP`, `CURRENT_DATE` |
| `->year()`, `->month()`, `->day()`, `->hour()`…, `->dayOfWeek()` | `EXTRACT(YEAR FROM d)`, `EXTRACT(ISODOW FROM d)` |
| `->extract(DatePart::Week)`, `Quarter`, `IsoYear`, `DayOfYear`, `Epoch`, `Microsecond` | `EXTRACT(WEEK FROM d)`, `QUARTER`, `ISOYEAR`, `DOY`, `EPOCH`, `MICROSECOND`: weeks are of ISO |
| `->truncate(TimeUnit::Month)` | `DATE_TRUNC('month', d)` |
| `->plus(1, TimeUnit::Month)`, `->minus(new DateInterval('P7D'))` | `d + INTERVAL '1' MONTH`, `d - INTERVAL '7' DAY` |
| `->diff($other, TimeUnit::Day)` | `DATE_DIFF('day', other, d)`: whole ones passed |
| `->atTimeZone('Europe/Berlin')` | `d AT TIME ZONE 'Europe/Berlin'` |
| `->format('d.m.Y')` | `CAST(d AS text FORMAT 'DD.MM.YYYY')` |
| `$text->toDateTime('d.m.Y')` | `CAST(s AS date FORMAT 'DD.MM.YYYY')`: the other way |
| `Sql::makeDate(2026, 2, 28)`, `Sql::makeTimestamp(…)`, `$seconds->toTimestamp()` | `MAKE_DATE(2026, 2, 28)`, `MAKE_TIMESTAMP(…)`, `TO_TIMESTAMP(n)` |
| `->lastDay()` | `LAST_DAY(d)`: of its month |
| `->dateBin(new DateInterval('PT15M'))` | `DATE_BIN(INTERVAL '15' MINUTE, d, TIMESTAMP '2001-01-01 00:00:00')`: 10:38 is 10:30 |

```php
$q = (new Rows())->from($orders);
$month = $orders->created_at->format('Y-m');

$query = new SelectQuery([
    'month' => $month,
    'total' => $q->sum($orders->total),
], $q->groupBy($month)->orderBy($month));
```
```json
[
  {"month":"2026-04","total":"220.00"},
  {"month":"2026-05","total":"20.00"}
]
```

A month later than January 31 is a day that does not exist. It is an error, not February 28: so `minus()` of what was added always gives the date back.

A text is read exactly by its format. `25/12-2026` by `d.m.Y` and February 30 are errors in both databases, where `TO_DATE` of PostgreSQL would read the first and MySQL give NULL.

## Times of day

A column `Column::time()` is a time by the clock. In PHP it is a text, `'10:30'` or `'10:30:00.5'`; what is no time of day is an error.

| Objects | A string |
|---|---|
| `Sql::currentTime()` | `CURRENT_TIME`: by the clock of the connection |
| `$d->time()` | `CAST(d AS time)` |
| `$t->less('10:30')`, `->greaterOrEquals()`, `->between('9:00', '18:00')` | `t < TIME '10:30'` |
| `->hour()`, `->minute()`, `->second()` | `EXTRACT(HOUR FROM t)` |
| `->plus(1, TimeUnit::Hour)`, `->minus(new DateInterval('PT30M'))` | `t + INTERVAL '1' HOUR` |
| `$closes->since($opens)` | `closes - opens`: a duration |
| `->format('H:i')` | `CAST(t AS text FORMAT 'HH24:MI')` |

```php
use EugeneErg\Preparer\Ddl\CreateTable;
use EugeneErg\Preparer\Enum\TimeUnit;
use EugeneErg\Preparer\Schema\Column;
use EugeneErg\Preparer\Source\Table;

$shops = new Table('shops', columns: [
    'name'   => Column::varchar(50),
    'opens'  => Column::time(),
    'closes' => Column::time(),
]);
$db->execute(new CreateTable($shops));
$db->execute((new Rows())->insert($shops, ['name' => 'Corner', 'opens' => '08:00', 'closes' => '23:30']));

$query = (new Rows())
    ->from($shops)
    ->where($shops->opens->lessOrEquals('10:00'))
    ->select([
        'name'  => $shops->name,
        'opens' => $shops->opens->format('H:i'),
        'later' => $shops->closes->plus(1, TimeUnit::Hour),
    ]);
```
```json
[
  {"name":"Corner","opens":"08:00","later":"00:30:00"}
]
```

It goes on around the clock: an hour after 23:30 is 00:30 in both databases, where MySQL alone would make 24:30.

A date of PHP has a zone. Next to a column without one it is the time on its clock; next to `timestampTz()` it is the moment, whatever the zone of the session.

## Functions of your own

A function that is in the database, yours or of an extension, is described once and called as an object. See [Functions, procedures and triggers](./routines).

All of them, with what differs in the databases: [functions.md](https://github.com/EugeneErg/Preparer/blob/master/docs/functions.md).
