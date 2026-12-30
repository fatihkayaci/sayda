<?php
// Monthly lead totals. Opens only with the 'report_password' set in the server's form-config.php.
require __DIR__ . '/metrics.php';

$config = is_file(__DIR__ . '/form-config.php') ? include __DIR__ . '/form-config.php' : [];
$password = is_array($config) ? (string) ($config['report_password'] ?? '') : '';
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header('Content-Type: text/html; charset=UTF-8');
if (strlen($password) < 10) {
    http_response_code(404);
    exit('Rapor kapalı.');
}

$given = is_string($_POST['password'] ?? null) ? $_POST['password'] : '';
$open = $given !== '' && hash_equals($password, $given);
if ($given !== '' && !$open) {
    sleep(2);
}

$typeLabels = ['phone' => 'Telefon düğmesi', 'quote' => 'Teklif formu', 'contact' => 'İletişim formu'];
$sourceLabels = ['google' => 'Google', 'google-ads' => 'Google reklamı', 'search' => 'Diğer arama motoru', 'ai' => 'Yapay zekâ',
    'social' => 'Sosyal medya', 'other-site' => 'Başka site', 'direct' => 'Doğrudan', 'unknown' => 'Bilinmiyor'];
$h = fn($text) => htmlspecialchars((string) $text, ENT_QUOTES, 'UTF-8');

$months = [];
if ($open && is_file(LEADS_FILE)) {
    foreach (file(LEADS_FILE, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        $row = explode(',', $line);
        if (count($row) !== 5 || !isset($typeLabels[$row[1]])) {
            continue;
        }
        [$time, $type, $page, $landing, $source] = $row;
        $month = substr($time, 0, 7);
        $months[$month] ??= ['types' => [], 'sources' => [], 'landings' => [], 'rows' => []];
        foreach (['types' => $typeLabels[$type], 'sources' => $sourceLabels[$source] ?? $source, 'landings' => $landing ?: '-'] as $group => $key) {
            $months[$month][$group][$key] = ($months[$month][$group][$key] ?? 0) + 1;
        }
        $months[$month]['rows'][] = [$time, $typeLabels[$type], $page, $landing, $sourceLabels[$source] ?? $source];
    }
    krsort($months);
}
?>
<!doctype html>
<html lang="tr">
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Telefon ve form raporu</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 860px; margin: 32px auto; padding: 0 16px; color: #1b2430; }
  section { margin: 32px 0; } table { border-collapse: collapse; width: 100%; margin: 12px 0 24px; }
  th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid #d9dee5; overflow-wrap: anywhere; }
  td:last-child.n { text-align: right; } input, button { font: inherit; padding: 8px 12px; }
</style>
<h1>Telefon ve form raporu</h1>
<?php if (!$open): ?>
  <form method="post">
    <label>Şifre <input type="password" name="password" autocomplete="current-password" required autofocus></label>
    <button>Aç</button>
    <?php if ($given !== ''): ?><p>Şifre yanlış.</p><?php endif; ?>
  </form>
<?php elseif (!$months): ?>
  <p>Henüz kayıt yok.</p>
<?php else: ?>
  <p>Telefon satırı, düğmeye basanları sayar; görüşme olup olmadığını göstermez. Bir ziyarette en fazla bir kez sayılır.</p>
  <?php foreach ($months as $month => $data): ?>
    <section>
      <h2><?= $h($month) ?>: toplam <?= count($data['rows']) ?></h2>
      <?php foreach (['types' => 'Ne yaptı?', 'sources' => 'Nereden geldi?', 'landings' => 'İlk açtığı sayfa'] as $group => $title): arsort($data[$group]); ?>
        <table><tr><th><?= $title ?></th><th></th></tr>
          <?php foreach ($data[$group] as $label => $count): ?><tr><td><?= $h($label) ?></td><td class="n"><?= $count ?></td></tr><?php endforeach; ?>
        </table>
      <?php endforeach; ?>
      <details><summary>Tek tek kayıtlar</summary>
        <table><tr><th>Zaman</th><th>Ne</th><th>Hangi sayfada</th><th>İlk sayfa</th><th>Kaynak</th></tr>
          <?php foreach (array_reverse($data['rows']) as $row): ?><tr><?php foreach ($row as $cell): ?><td><?= $h($cell) ?></td><?php endforeach; ?></tr><?php endforeach; ?>
        </table>
      </details>
    </section>
  <?php endforeach; ?>
<?php endif; ?>
</html>
