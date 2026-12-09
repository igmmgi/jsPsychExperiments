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

// Legacy callers that do not request a verified completion code receive plain "OK"
$wants_completion = array_key_exists('session_token', $post_data) || array_key_exists('completion_type', $post_data);
if (!$wants_completion) {
    http_response_code(200);
    echo 'OK';
    exit;
}

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

// Helper: count valid non-empty CSV data rows (excluding header row)
function count_csv_data_rows(string $csv): int {
    $stream = fopen('php://temp', 'r+');
    if ($stream === false) {
        return 0;
    }
    fwrite($stream, $csv);
    rewind($stream);
    $rows = 0;
    $header_seen = false;
    while (($row = fgetcsv($stream, 0, ',', '"', '')) !== false) {
        if (count($row) === 1 && ($row[0] === null || trim($row[0]) === '')) {
            continue;
        }
        if (!$header_seen) {
            $header_seen = true;
            continue;
        }
        $rows++;
    }
    fclose($stream);
    return $rows;
}

// Helper: atomically consume a single-use nonce inside the already-protected target_dir
function consume_nonce(string $dir, string $nonce, int $max_age_sec): bool {
    if (!preg_match('/^[a-f0-9]{16,64}$/', $nonce)) {
        return false;
    }
    $path = $dir . DIRECTORY_SEPARATOR . '.used_nonces.json';
    $fh = @fopen($path, 'c+');
    if ($fh === false) {
        return false;
    }
    if (!flock($fh, LOCK_EX)) {
        fclose($fh);
        return false;
    }
    $contents = stream_get_contents($fh);
    $used = is_string($contents) && $contents !== '' ? json_decode($contents, true) : [];
    if (!is_array($used)) {
        $used = [];
    }
    $now = time();
    // Prune expired nonces
    foreach ($used as $k => $ts) {
        if (!is_int($ts) || ($now - $ts) > $max_age_sec) {
            unset($used[$k]);
        }
    }
    if (isset($used[$nonce])) {
        flock($fh, LOCK_UN);
        fclose($fh);
        return false; // Replay detected
    }
    $used[$nonce] = $now;
    ftruncate($fh, 0);
    rewind($fh);
    fwrite($fh, (string)json_encode($used));
    fflush($fh);
    flock($fh, LOCK_UN);
    fclose($fh);
    return true;
}

$verified = false;
$completion_code = null;
$completion_url = null;

$session_token = is_string($post_data['session_token'] ?? null) ? $post_data['session_token'] : '';
$completion_type = is_string($post_data['completion_type'] ?? null) ? $post_data['completion_type'] : 'full';
if (!in_array($completion_type, ['full', 'early_exit'], true)) {
    $completion_type = 'full';
}

// Only evaluate completion codes for primary data/ uploads (never interaction_data/)
$is_primary_data = ($data_sub_dir === 'data' || strpos($data_sub_dir, 'data/') === 0);
$cfg_path = __DIR__ . DIRECTORY_SEPARATOR . 'completion_codes.php';

if ($is_primary_data && $session_token !== '' && is_file($cfg_path)) {
    $cfg = require $cfg_path;
    $secret = is_string($cfg['secret'] ?? null) ? $cfg['secret'] : '';
    $max_age = isset($cfg['max_token_age_sec']) ? (int)$cfg['max_token_age_sec'] : 14400;
    $canonical_sub = str_replace(DIRECTORY_SEPARATOR, '/', ltrim(substr($real_exp_dir, strlen($real_bucket)), '/\\'));
    $exp_key = $bucket . '/' . $canonical_sub;
    $rule = $cfg['experiments'][$exp_key][$completion_type] ?? null;

    if (
        is_array($rule) &&
        strlen($secret) >= 32 &&
        strpos($secret, 'REPLACE_WITH') !== 0 &&
        strpos($session_token, '.') !== false
    ) {
        [$payload_b64, $sig] = explode('.', $session_token, 2);
        $expected_sig = hash_hmac('sha256', $payload_b64, $secret);
        if (hash_equals($expected_sig, $sig)) {
            $pad = strlen($payload_b64) % 4;
            $b64 = strtr($payload_b64, '-_', '+/') . ($pad ? str_repeat('=', 4 - $pad) : '');
            $payload = json_decode((string)base64_decode($b64, true), true);

            if (
                is_array($payload) &&
                ($payload['exp'] ?? null) === $exp_key &&
                isset($payload['ts'], $payload['nonce']) &&
                is_int($payload['ts']) &&
                is_string($payload['nonce'])
            ) {
                $elapsed = time() - $payload['ts'];
                $min_dur = isset($rule['min_duration_sec']) ? (int)$rule['min_duration_sec'] : 0;
                $min_rows = isset($rule['min_rows']) ? (int)$rule['min_rows'] : 0;
                $data_rows = count_csv_data_rows($data);

                $nonce_dir = $real_exp_dir . DIRECTORY_SEPARATOR . 'data';
                if (!is_dir($nonce_dir)) {
                    @mkdir($nonce_dir, 0750, true);
                }
                $nonce_htaccess = $nonce_dir . DIRECTORY_SEPARATOR . '.htaccess';
                if (is_dir($nonce_dir) && !file_exists($nonce_htaccess)) {
                    @file_put_contents(
                        $nonce_htaccess,
                        "<IfModule mod_authz_core.c>\n    Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n    Order deny,allow\n    Deny from all\n</IfModule>\n",
                        LOCK_EX
                    );
                }

                if (
                    $elapsed >= $min_dur &&
                    $elapsed <= $max_age &&
                    $data_rows >= $min_rows &&
                    consume_nonce($nonce_dir, $payload['nonce'], $max_age)
                ) {
                    $code = is_string($rule['code'] ?? null) ? $rule['code'] : '';
                    $url = is_string($rule['url'] ?? null) ? $rule['url'] : '';
                    if ($code !== '' && strpos($code, 'REPLACE_WITH') !== 0) {
                        $verified = true;
                        $completion_code = $code;
                        $completion_url = ($url !== '' && strpos($url, 'REPLACE_WITH') !== 0) ? $url : null;
                    }
                }
            }
        }
    }
}

http_response_code(200);
echo json_encode([
    'status' => 'ok',
    'verified' => $verified,
    'completion_code' => $completion_code,
    'completion_url' => $completion_url,
]);
