<?php
// Runs every PHP example of the Preparer pages on PostgreSQL and on MySQL, so the guide cannot drift away from the
// package unnoticed.
//
//   PREPARER_PG_DSN=… PREPARER_MYSQL_DSN=… php scripts/check-preparer-examples.php path/to/vendor/autoload.php [page]
//
// A page is run from the top, once in each database, over the tables of docs/preparer/tables.md (the block after
// <!-- the tables -->) and the rows of scripts/examples/preparer.php. What stands after an example is checked:
//
//   ```sql [PostgreSQL] and ```sql [MySQL]   the text of $query, spaces and line ends aside
//   ```json                                  its rows, the same in both databases
//   ```text                                  a part of the message of the exception it throws, or what it prints
//
// A $query that is given anew is run in any case. Two examples in one code group, objects and a string, give the same
// SQL. <!-- not run --> before an example skips it, <!-- PostgreSQL only --> runs it there only. With WRITE=1 the
// checked blocks are written anew.
declare(strict_types=1);

use EugeneErg\Preparer\Query\Statement;
use EugeneErg\PreparerAssert\AssertRowMapper;
use EugeneErg\PreparerPdo\Connection;

require realpath($argv[1] ?? '') ?: exit("Usage: php scripts/check-preparer-examples.php path/to/vendor/autoload.php [page]\n");

const BLOCK = '{(?:<!-- (?<mark>not run|PostgreSQL only|the tables) -->\s*)?^```(?<lang>\w+)(?<title> \[[^\]]+\])?[^\n]*\n(?<body>.*?)^```$}ms';
$pages = __DIR__ . '/../docs/preparer/';
$write = getenv('WRITE') === '1';
$failed = $count = 0;

$connect = static function (string $family): Connection {
    $pdo = new PDO((string) getenv($family === 'PostgreSQL' ? 'PREPARER_PG_DSN' : 'PREPARER_MYSQL_DSN'));
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    if ($family === 'PostgreSQL') {
        $pdo->exec('CREATE EXTENSION IF NOT EXISTS btree_gist; DROP SCHEMA IF EXISTS preparer_docs CASCADE; CREATE SCHEMA preparer_docs; SET search_path TO preparer_docs, public');
    } else {
        $pdo->exec('DROP DATABASE IF EXISTS preparer_docs');
        $pdo->exec('CREATE DATABASE preparer_docs');
        $pdo->exec('USE preparer_docs');
    }

    return new Connection($pdo, mapper: class_exists(AssertRowMapper::class) ? new AssertRowMapper() : null);
};

$plain = static fn (string $sql): string => (string) preg_replace(['/\s+/', '/\( /', '/ \)/'], [' ', '(', ')'], trim($sql));

// a line for each part of the outermost query
$pretty = static function (string $sql): string {
    $out = '';
    $depth = 0;

    foreach (preg_split('/(\(|\)|\'[^\']*\'| (?=(?:FROM|WHERE|(?:LEFT |INNER |CROSS |RIGHT |FULL )?JOIN|GROUP BY|HAVING|ORDER BY|LIMIT|UNION|INTERSECT|EXCEPT|SET|VALUES|RETURNING|ON CONFLICT|ON DUPLICATE|WHEN)\b)(?<!LEFT |INNER |CROSS |RIGHT |FULL ))/', $sql, -1, PREG_SPLIT_DELIM_CAPTURE) ?: [] as $part) {
        $depth += $part === '(' ? 1 : ($part === ')' ? -1 : 0);
        $out .= $part === ' ' && $depth === 0 ? "\n" : $part;
    }

    return $out;
};

$tables = (string) file_get_contents($pages . 'tables.md');
preg_match_all(BLOCK, $tables, $found, PREG_SET_ORDER);
$prelude = current(array_filter($found, static fn (array $b): bool => ($b['mark'] ?? '') === 'the tables'))['body'] ?? exit("No <!-- the tables --> in tables.md\n");

$runPage = static function (string $page, string $family, string $markdown) use ($connect, $prelude, $plain, $pretty, $write, &$failed, &$count): string {
    preg_match_all(BLOCK, $markdown, $blocks, PREG_SET_ORDER | PREG_OFFSET_CAPTURE);
    $db = $connect($family);
    $scope = ['db' => $db, 'pdo' => null];
    $run = static function (string $__code, array &$__scope): string {
        extract($__scope, EXTR_REFS);
        // the page is run once in each database, and an enum is declared once
        $__code = (string) preg_replace_callback('/^enum (\w+).*?^}$/ms', static fn (array $m): string => enum_exists($m[1]) ? '' : $m[0], $__code);
        ob_start();

        try {
            eval($__code);
        } finally {
            $__printed = (string) ob_get_clean();
            $__scope = array_diff_key(get_defined_vars(), ['__code' => 1, '__scope' => 1, '__printed' => 1]);
        }

        return $__printed;
    };
    $uses = static function (string $code): string {
        // an import is of the whole page
        static $all = [];
        preg_match_all('/^use [^;(]+;/m', $code, $m);
        array_map(static function (string $u) use (&$all): void { $all[$u] = $u; }, $m[0]);

        return implode("\n", $all) . "\n" . preg_replace('/^use [^;(]+;\n?/m', '', $code);
    };
    $run($uses($prelude), $scope);
    $run($uses((string) preg_replace('/^<\?php\s*/', '', (string) file_get_contents(__DIR__ . '/examples/preparer.php'))), $scope);
    $before = null;     // the SQL of the example before, in the same code group
    $end = 0;
    $error = null;      // what the last example threw, until a ```text says so
    $printed = '';
    $where = '';
    $replace = [];
    $fail = static function (string $why) use (&$failed, &$where, $family): void {
        $failed++;
        echo "FAIL $where, $family: $why\n\n";
    };

    foreach ($blocks as $block) {
        [$body, $offset] = $block['body'];
        $lang = $block['lang'][0];
        $title = trim($block['title'][0] ?? '', ' []');
        $mark = $block['mark'][0] ?? '';
        $line = substr_count(substr($markdown, 0, $offset), "\n");
        $inGroup = !preg_match('/:::/', substr($markdown, $end, $block[0][1] - $end));
        $end = $block[0][1] + strlen($block[0][0]);

        if ($lang === 'php') {
            if ($error !== null) {
                $fail(get_class($error) . ': ' . $error->getMessage());
                $error = null;
            }

            $where = "$page:$line";
            $skipped = $mark === 'PostgreSQL only' && $family !== 'PostgreSQL';

            // a class is declared once, by the first of the two databases
            $declared = preg_match('/^(?:final |readonly |abstract )*class (\w+)/m', $body, $class) === 1 && class_exists($class[1], false);
            $ran = !$skipped && $mark !== 'not run' && $mark !== 'the tables' && !$declared;

            if (!$ran) {
                $declared && $uses($body);
                $before = null;
                continue;
            }

            $count++;
            $was = $scope;

            try {
                $printed = $run($uses($body), $scope);
                $query = $scope['query'] ?? null;

                if ($query instanceof Statement && $query !== ($was['query'] ?? null)) {
                    $db->fetchAll($query);
                }

                // the statement this example made, run or not
                $made = array_filter($scope, static fn (mixed $v, string $name): bool => $v instanceof Statement && $v !== ($was[$name] ?? null), ARRAY_FILTER_USE_BOTH);

                if ($made !== []) {
                    try {
                        $sql = $db->compile(end($made))->sql;
                    } catch (Throwable) {
                        $sql = null;
                    }

                    if ($inGroup && $title === 'A string' && $before !== null && $before !== $sql) {
                        $fail("the string gives another SQL:\n$before\n$sql");
                    }

                    $before = $sql;
                }
            } catch (Throwable $e) {
                $error = $e;
                $printed = '';
            }

            continue;
        }

        if ($skipped ?? true) {
            continue;
        }

        $actual = null;

        if ($lang === 'sql' && $title === $family) {
            $actual = $error === null ? $pretty($db->compile($scope['query'])->printable()) : null;
        } elseif ($lang === 'json') {
            $rows = $error === null ? $db->fetchAll($scope['query']) : [];
            $actual = "[\n" . implode(",\n", array_map(static fn (array $row): string => '  ' . json_encode(array_map(static fn (mixed $v): mixed => match (true) {
                $v instanceof DateTimeInterface => $v->format('Y-m-d H:i:s'),
                $v instanceof Stringable => (string) $v,
                default => $v,
            }, $row), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION), $rows)) . "\n]";
        } elseif ($lang === 'text' && ($ran ?? false)) {
            $actual = $error === null ? rtrim($printed) : (string) preg_replace('/\nSQL: .*/s', '', $error->getMessage());

            // the words of a database around a message are its own: the page has the message
            if ($error !== null && trim($body) !== '' && trim($body) !== '?' && str_contains($error->getMessage(), trim($body))) {
                $actual = $body;
            }

            $error = null;
        }

        if ($actual === null || $error !== null) {
            continue;
        }

        if ($write && ($family === 'PostgreSQL' || $title === 'MySQL')) {
            $replace[] = [$offset, strlen($body), rtrim($actual) . "\n"];
        } elseif ($plain($actual) !== $plain($body)) {
            $fail("line $line is not\n$actual");
        }
    }

    if ($error !== null) {
        $fail(get_class($error) . ': ' . $error->getMessage());
    }

    foreach (array_reverse($replace) as [$offset, $length, $text]) {
        $markdown = substr_replace($markdown, $text, $offset, $length);
    }

    return $markdown;
};

foreach (glob($pages . '*.md') ?: [] as $file) {
    $page = basename($file);

    if (isset($argv[2]) && $page !== $argv[2] . '.md') {
        continue;
    }

    $markdown = (string) file_get_contents($file);

    foreach (['PostgreSQL', 'MySQL'] as $family) {
        $markdown = $runPage($page, $family, $markdown);
    }

    $write && file_put_contents($file, $markdown);
}

echo "$count examples, $failed failed.\n";
exit($failed === 0 ? 0 : 1);
