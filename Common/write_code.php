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
        exit('Cross-origin request denied');
    }
}

$rel_path = $_POST['filename'] ?? null;
$data = $_POST['filedata'] ?? null;

if (!is_string($rel_path) || !is_string($data) || strlen($data) === 0 || strlen($data) > 256) {
    http_response_code(400);
    exit('Invalid code payload');
}

// Strip CR/LF to prevent log/row injection
$clean_code = str_replace(["\r", "\n", "\0"], '', $data);

if (strpos($rel_path, "\0") !== false || strpos($rel_path, '\\') !== false || strpos($rel_path, '..') !== false) {
    http_response_code(403);
    exit('Forbidden path');
}

$rel_path = '/' . ltrim($rel_path, '/');
$pattern = '#^/(Experiments(?:7\+|8\+)?)/([A-Za-z0-9_./-]+)/((?:code|data)(?:/[A-Za-z0-9_-]+)?)/([A-Za-z0-9_.-]+)$#';
if (!preg_match($pattern, $rel_path, $matches) || $matches[4][0] === '.') {
    http_response_code(403);
    exit('Disallowed target path');
}

$bucket = $matches[1];
$exp_sub_path = $matches[2];
$sub_dir = $matches[3];
$file_stem = $matches[4];

$doc_root = rtrim($_SERVER['DOCUMENT_ROOT'] ?? '', '/\\');
$real_bucket = $doc_root !== '' ? realpath($doc_root . DIRECTORY_SEPARATOR . $bucket) : false;
$real_exp_dir = $doc_root !== '' ? realpath($doc_root . DIRECTORY_SEPARATOR . $bucket . DIRECTORY_SEPARATOR . $exp_sub_path) : false;

if (
    $real_bucket === false ||
    $real_exp_dir === false ||
    !is_dir($real_exp_dir) ||
    strpos($real_exp_dir . DIRECTORY_SEPARATOR, $real_bucket . DIRECTORY_SEPARATOR) !== 0
) {
    http_response_code(403);
    exit('Experiment directory not found');
}

$target_dir = $real_exp_dir . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $sub_dir);
if (!is_dir($target_dir) && !mkdir($target_dir, 0750, true) && !is_dir($target_dir)) {
    http_response_code(500);
    exit('Unable to prepare directory');
}

$htaccess_path = $target_dir . DIRECTORY_SEPARATOR . '.htaccess';
if (!file_exists($htaccess_path)) {
    @file_put_contents(
        $htaccess_path,
        "<IfModule mod_authz_core.c>\n    Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n    Order deny,allow\n    Deny from all\n</IfModule>\n",
        LOCK_EX
    );
}

$target_file = $target_dir . DIRECTORY_SEPARATOR . $file_stem . '.csv';
file_put_contents($target_file, $clean_code . PHP_EOL, FILE_APPEND | LOCK_EX);

http_response_code(200);
echo 'OK';
