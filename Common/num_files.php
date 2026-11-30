<?php
declare(strict_types=1);

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    exit('Method Not Allowed');
}

if (!empty($_SERVER['HTTP_ORIGIN']) && $_SERVER['HTTP_ORIGIN'] !== 'null') {
    $origin_host = parse_url($_SERVER['HTTP_ORIGIN'], PHP_URL_HOST);
    $server_host = explode(':', $_SERVER['HTTP_HOST'] ?? '')[0];
    if (!is_string($origin_host) || strcasecmp($origin_host, $server_host) !== 0) {
        http_response_code(403);
        exit('0');
    }
}

$directory = $_POST['dir'] ?? null;
if (!is_string($directory) || strlen($directory) === 0) {
    http_response_code(400);
    exit('0');
}

if (strpos($directory, "\0") !== false || strpos($directory, '\\') !== false || strpos($directory, '..') !== false) {
    http_response_code(403);
    exit('0');
}

$directory = '/' . trim($directory, '/') . '/';
$pattern = '#^/(Experiments(?:7\+|8\+)?)/([A-Za-z0-9_./-]+/(?:data|data_rating)(?:/[A-Za-z0-9_-]+)?)/$#';
if (!preg_match($pattern, $directory, $matches)) {
    http_response_code(403);
    exit('0');
}

$bucket = $matches[1];
$sub_path = $matches[2];

$doc_root = rtrim($_SERVER['DOCUMENT_ROOT'] ?? '', '/\\');
$real_bucket = $doc_root !== '' ? realpath($doc_root . DIRECTORY_SEPARATOR . $bucket) : false;
$real_dir = $doc_root !== '' ? realpath($doc_root . DIRECTORY_SEPARATOR . $bucket . DIRECTORY_SEPARATOR . $sub_path) : false;

if (
    $real_bucket === false ||
    $real_dir === false ||
    !is_dir($real_dir) ||
    strpos($real_dir . DIRECTORY_SEPARATOR, $real_bucket . DIRECTORY_SEPARATOR) !== 0
) {
    echo 0;
    exit;
}

// Count only .csv and .json participant files (ignores .htaccess or dotfiles)
$csv_files = glob($real_dir . DIRECTORY_SEPARATOR . '*.csv') ?: [];
$json_files = glob($real_dir . DIRECTORY_SEPARATOR . '*.json') ?: [];
echo count($csv_files) + count($json_files);
