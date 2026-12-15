<?php

try {
    $fpm = @fsockopen('127.0.0.1', 9000, timeout: 2);
    if ($fpm === false) {
        exit(1);
    }
    fclose($fpm);

    $dsn = sprintf(
        'pgsql:host=%s;port=%s;dbname=%s;connect_timeout=2',
        getenv('DB_HOST'),
        getenv('DB_PORT'),
        getenv('DB_DATABASE'),
    );
    $pdo = new PDO($dsn, getenv('DB_USERNAME'), getenv('DB_PASSWORD'));
    exit((int) $pdo->query('SELECT 1')->fetchColumn() === 1 ? 0 : 1);
} catch (Throwable) {
    fwrite(STDERR, "PostgreSQL connection check failed.\n");
    exit(1);
}
