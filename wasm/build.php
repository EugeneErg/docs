<?php

declare(strict_types=1);

/**
 * Packs translate.php with its vendor/ into one gzip-compressed PHAR for the browser: only the PHP files a run
 * loads, no tests or docs. Run with `php -d phar.readonly=0 wasm/build.php <target>` after `composer install` here.
 */

$target = $argv[1] ?? __DIR__ . '/../docs/public/wasm/translator.phar';
@mkdir(dirname($target), 0777, true);
@unlink($target);

$phar = new Phar($target);
$phar->startBuffering();
$files = new RecursiveIteratorIterator(new RecursiveDirectoryIterator(__DIR__, FilesystemIterator::SKIP_DOTS));
$count = 0;

foreach ($files as $file) {
    $path = substr($file->getPathname(), strlen(__DIR__) + 1);

    if (str_ends_with($path, '.php') && $path !== 'build.php' && preg_match('#(^|/)(tests?|docs|static-analysis|ci)/#', $path) !== 1) {
        $phar->addFile($file->getPathname(), $path);
        ++$count;
    }
}

$phar->setStub('<?php __HALT_COMPILER();');
$phar->compressFiles(Phar::GZ);
$phar->stopBuffering();

printf("%s: %d files, %d bytes\n", $target, $count, filesize($target));
