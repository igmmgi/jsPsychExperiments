<?php
declare(strict_types=1);

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    exit('Method Not Allowed');
}

// Block cross-site CSRF requests (including sandboxed Origin: null) when an Origin header is sent
if (!empty($_SERVER['HTTP_ORIGIN'])) {
    $origin_host = parse_url($_SERVER['HTTP_ORIGIN'], PHP_URL_HOST);
    $server_host = explode(':', $_SERVER['HTTP_HOST'] ?? '')[0];
    if (!is_string($origin_host) || strcasecmp($origin_host, $server_host) !== 0) {
        http_response_code(403);
        exit('Cross-origin request denied');
    }
}

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

// Cap raw request body at 4 KB
$raw_input = file_get_contents('php://input', false, null, 0, 4097);
if ($raw_input === false || strlen($raw_input) === 0 || strlen($raw_input) > 4096) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid payload']);
    exit;
}

$post_data = json_decode($raw_input, true);
if (!is_array($post_data) || !isset($post_data['exp']) || !is_string($post_data['exp'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing exp']);
    exit;
}

$exp = trim($post_data['exp'], "/ \t\r\n");
if (
    $exp === '' ||
    strpos($exp, "\0") !== false ||
    strpos($exp, '\\') !== false ||
    strpos($exp, '..') !== false ||
    !preg_match('#^(Experiments(?:7\+|8\+)?)/([A-Za-z0-9_./-]+)$#', $exp, $m)
) {
    http_response_code(403);
    echo json_encode(['error' => 'Disallowed experiment path']);
    exit;
}

// Verify experiment directory exists canonically inside DOCUMENT_ROOT
$doc_root = rtrim($_SERVER['DOCUMENT_ROOT'] ?? '', '/\\');
$real_bucket = $doc_root !== '' ? realpath($doc_root . DIRECTORY_SEPARATOR . $m[1]) : false;
$real_exp_dir = $doc_root !== '' ? realpath($doc_root . DIRECTORY_SEPARATOR . $exp) : false;
if (
    $real_bucket === false ||
    $real_exp_dir === false ||
    !is_dir($real_exp_dir) ||
    strpos($real_exp_dir . DIRECTORY_SEPARATOR, $real_bucket . DIRECTORY_SEPARATOR) !== 0
) {
    http_response_code(403);
    echo json_encode(['error' => 'Experiment not found']);
    exit;
}

$canonical_sub = str_replace(DIRECTORY_SEPARATOR, '/', ltrim(substr($real_exp_dir, strlen($real_bucket)), '/\\'));
$canonical_exp = $m[1] . '/' . $canonical_sub;

$cfg_path = __DIR__ . DIRECTORY_SEPARATOR . 'completion_codes.php';
if (!is_file($cfg_path)) {
    echo json_encode(['session_token' => null]);
    exit;
}

$cfg = require $cfg_path;
$secret = $cfg['secret'] ?? '';
if (!is_string($secret) || strlen($secret) < 32 || strpos($secret, 'REPLACE_WITH') === 0) {
    echo json_encode(['session_token' => null]);
    exit;
}

$payload = (string)json_encode([
    'exp' => $canonical_exp,
    'ts' => time(),
    'nonce' => bin2hex(random_bytes(12)),
]);
$payload_b64 = rtrim(strtr(base64_encode($payload), '+/', '-_'), '=');
$sig = hash_hmac('sha256', $payload_b64, $secret);

echo json_encode(['session_token' => $payload_b64 . '.' . $sig]);

