<?php
declare(strict_types=1);

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    exit('Method Not Allowed');
}

// Block cross-site CSRF requests when an Origin header is sent by the browser
if (!empty($_SERVER['HTTP_ORIGIN']) && $_SERVER['HTTP_ORIGIN'] !== 'null') {
    $origin_host = parse_url($_SERVER['HTTP_ORIGIN'], PHP_URL_HOST);
    $server_host = explode(':', $_SERVER['HTTP_HOST'] ?? '')[0];
    if (!is_string($origin_host) || strcasecmp($origin_host, $server_host) !== 0) {
        http_response_code(403);
        exit('Cross-origin request denied');
    }
}

// Cap raw request body at 10 MB to prevent disk-exhaustion DoS
$max_bytes = 10 * 1024 * 1024;
$raw_input = file_get_contents('php://input', false, null, 0, $max_bytes + 1);
if ($raw_input === false || strlen($raw_input) === 0 || strlen($raw_input) > $max_bytes) {
    http_response_code(413);
    exit('Invalid or oversized payload');
}

$post_data = json_decode($raw_input, true);
if (!is_array($post_data) || !isset($post_data['filename'], $post_data['filedata'])) {
    http_response_code(400);
    exit('Malformed JSON payload');
}

$rel_path = $post_data['filename'];
$data = $post_data['filedata'];

if (!is_string($rel_path) || !is_string($data)) {
    http_response_code(400);
    exit('Invalid field types');
}

// Reject null bytes, backslashes, and directory traversal segments
if (strpos($rel_path, "\0") !== false || strpos($rel_path, '\\') !== false || strpos($rel_path, '..') !== false) {
    http_response_code(403);
    exit('Forbidden path');
}

// Confine writes strictly to /Experiments[7+|8+]/<exp>/(data|data_rating|interaction|interaction_data)[/<sub>]/<stem>
$rel_path = '/' . ltrim($rel_path, '/');
$pattern = '#^/(Experiments(?:7\+|8\+)?)/([A-Za-z0-9_./-]+)/((?:data|data_rating|interaction|interaction_data)(?:/[A-Za-z0-9_-]+)?)/([A-Za-z0-9_.-]+)$#';
if (!preg_match($pattern, $rel_path, $matches) || $matches[4][0] === '.') {
    http_response_code(403);
    exit('Disallowed target path');
}

$bucket = $matches[1];
$exp_sub_path = $matches[2];
$data_sub_dir = $matches[3];
$file_stem = $matches[4];

// Symlink-safe canonical confinement inside the target Experiments* root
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

$target_dir = $real_exp_dir . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $data_sub_dir);
if (!is_dir($target_dir) && !mkdir($target_dir, 0750, true) && !is_dir($target_dir)) {
    http_response_code(500);
    exit('Unable to prepare data directory');
}

// Automatically protect newly created or unprotected data directories from direct HTTP GET access
$htaccess_path = $target_dir . DIRECTORY_SEPARATOR . '.htaccess';
if (!file_exists($htaccess_path)) {
    @file_put_contents(
        $htaccess_path,
        "<IfModule mod_authz_core.c>\n    Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n    Order deny,allow\n    Deny from all\n</IfModule>\n",
        LOCK_EX
    );
}

// Atomic exclusive create ('xb') prevents overwriting existing participant files
$target_file = $target_dir . DIRECTORY_SEPARATOR . $file_stem . '.csv';
$fp = @fopen($target_file, 'xb');
if ($fp === false) {
    http_response_code(409);
    exit('File already exists');
}

flock($fp, LOCK_EX);
fwrite($fp, $data);
fflush($fp);
flock($fp, LOCK_UN);
fclose($fp);

http_response_code(200);
echo 'OK';
