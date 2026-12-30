<?php
// Lead counter: phone button taps (POSTed by scripts/leads.ts) and sent forms (recorded by form.php).
// Stores no IP address, cookie or personal data. metrics-report.php shows the totals.

date_default_timezone_set('Europe/Istanbul');

// Kept next to public_html, not inside it: uploading a new dist never touches it and nobody can download it.
const LEADS_DIR = __DIR__ . '/../sayda-metrics';
const LEADS_FILE = LEADS_DIR . '/leads.csv';
const LEADS_MAX_BYTES = 2 * 1024 * 1024;
const LEAD_SOURCES = ['google', 'google-ads', 'search', 'ai', 'social', 'other-site', 'direct'];

function lead_path($value): string
{
    $path = is_string($value) ? (string) parse_url($value, PHP_URL_PATH) : '';
    return preg_match('#^/[a-z0-9/_-]{0,150}$#i', $path) ? $path : '';
}

function lead_source($value): string
{
    return in_array($value, LEAD_SOURCES, true) ? $value : 'unknown';
}

function record_lead(string $type, string $page, string $landing, string $source): bool
{
    if (!is_dir(LEADS_DIR) && !@mkdir(LEADS_DIR, 0700, true)) {
        error_log('Sayda metrics: cannot create ' . LEADS_DIR);
        return false;
    }
    if (is_file(LEADS_FILE) && filesize(LEADS_FILE) > LEADS_MAX_BYTES) {
        error_log('Sayda metrics: leads.csv is full');
        return false;
    }
    $row = implode(',', [date('Y-m-d H:i'), $type, $page, $landing, $source]) . "\n";
    return @file_put_contents(LEADS_FILE, $row, FILE_APPEND | LOCK_EX) !== false;
}

// Included by form.php or metrics-report.php: only the functions above are needed.
if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') !== __FILE__) {
    return;
}

header('Cache-Control: no-store');
$sameSite = parse_url($_SERVER['HTTP_ORIGIN'] ?? '', PHP_URL_HOST) === parse_url('//' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST);
$isBot = preg_match('/bot|crawl|spider|headless|lighthouse/i', $_SERVER['HTTP_USER_AGENT'] ?? 'bot');
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || !$sameSite || $isBot) {
    http_response_code(400);
    exit;
}
record_lead('phone', lead_path($_POST['page'] ?? ''), lead_path($_POST['landing_page'] ?? ''), lead_source($_POST['visit_source'] ?? ''));
http_response_code(204);
