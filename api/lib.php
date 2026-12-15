<?php
declare(strict_types=1);

/** Wspólne funkcje: token antyspamowy, limit wysyłek, walidacja i wysyłka e-mail (SMTP lub mail()). */

if (!defined('NS_API')) {
    http_response_code(403);
    exit;
}

function ns_config(): array
{
    static $config = null;
    if ($config === null) {
        $config = require __DIR__ . '/config.php';
    }
    return $config;
}

function ns_data_dir(): string
{
    $dir = __DIR__ . '/data';
    if (!is_dir($dir)) {
        @mkdir($dir, 0750, true);
    }
    return $dir;
}

function ns_json(int $status, array $payload): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

/** Sekret do podpisywania tokenów – tworzony automatycznie przy pierwszym użyciu, poza repozytorium. */
function ns_secret(): string
{
    $file = ns_data_dir() . '/secret.key';
    if (is_file($file)) {
        $secret = trim((string) file_get_contents($file));
        if (strlen($secret) >= 32) {
            return $secret;
        }
    }
    $secret = bin2hex(random_bytes(32));
    file_put_contents($file, $secret, LOCK_EX);
    @chmod($file, 0640);
    return $secret;
}

function ns_make_token(): string
{
    $payload = time() . '.' . bin2hex(random_bytes(8));
    return $payload . '.' . hash_hmac('sha256', $payload, ns_secret());
}

/** Zwraca pusty string, gdy token jest poprawny, w przeciwnym razie kod błędu. */
function ns_check_token(string $token): string
{
    $cfg = ns_config();
    $parts = explode('.', $token);
    if (count($parts) !== 3 || !ctype_digit($parts[0])) {
        return 'token';
    }
    $expected = hash_hmac('sha256', $parts[0] . '.' . $parts[1], ns_secret());
    if (!hash_equals($expected, $parts[2])) {
        return 'token';
    }
    $age = time() - (int) $parts[0];
    if ($age < (int) $cfg['min_seconds']) {
        return 'too_fast';
    }
    if ($age > (int) $cfg['max_token_age']) {
        return 'expired';
    }
    // Token jednorazowy – ponowne użycie (np. przez bota) jest odrzucane.
    $used = ns_data_dir() . '/used-tokens.txt';
    $now = time();
    $kept = [];
    $fh = fopen($used, 'c+');
    if ($fh) {
        flock($fh, LOCK_EX);
        $content = stream_get_contents($fh) ?: '';
        foreach (explode("\n", $content) as $line) {
            if ($line === '') {
                continue;
            }
            [$t, $n] = array_pad(explode(' ', $line, 2), 2, '');
            if ($n === $parts[1]) {
                flock($fh, LOCK_UN);
                fclose($fh);
                return 'reused';
            }
            if ($now - (int) $t <= (int) $cfg['max_token_age']) {
                $kept[] = $line;
            }
        }
        $kept[] = $parts[0] . ' ' . $parts[1];
        ftruncate($fh, 0);
        rewind($fh);
        fwrite($fh, implode("\n", $kept) . "\n");
        flock($fh, LOCK_UN);
        fclose($fh);
    }
    return '';
}

function ns_client_ip(): string
{
    return (string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
}

/** Limit wysyłek na IP (przechowywany jako skrót, bez zapisywania adresu IP wprost). */
function ns_rate_limited(): bool
{
    $cfg = ns_config();
    [$shortMax, $shortWindow] = $cfg['limit_short'];
    [$dayMax, $dayWindow] = $cfg['limit_daily'];
    $key = hash_hmac('sha256', ns_client_ip(), ns_secret());
    $file = ns_data_dir() . '/rate-limit.json';
    $now = time();
    $fh = fopen($file, 'c+');
    if (!$fh) {
        return false;
    }
    flock($fh, LOCK_EX);
    $data = json_decode(stream_get_contents($fh) ?: '{}', true);
    if (!is_array($data)) {
        $data = [];
    }
    foreach ($data as $k => $times) {
        $data[$k] = array_values(array_filter((array) $times, fn($t) => $now - (int) $t < $dayWindow));
        if (!$data[$k]) {
            unset($data[$k]);
        }
    }
    $mine = $data[$key] ?? [];
    $recent = count(array_filter($mine, fn($t) => $now - (int) $t < $shortWindow));
    $limited = $recent >= $shortMax || count($mine) >= $dayMax;
    if (!$limited) {
        $mine[] = $now;
        $data[$key] = $mine;
    }
    ftruncate($fh, 0);
    rewind($fh);
    fwrite($fh, json_encode($data));
    flock($fh, LOCK_UN);
    fclose($fh);
    return $limited;
}

/** Sprawdza, czy żądanie pochodzi ze strony (nagłówek Origin lub Referer). */
function ns_origin_allowed(): bool
{
    $source = $_SERVER['HTTP_ORIGIN'] ?? $_SERVER['HTTP_REFERER'] ?? '';
    if ($source === '') {
        return false;
    }
    $host = strtolower((string) parse_url($source, PHP_URL_HOST));
    $own = strtolower((string) preg_replace('/:\d+$/', '', (string) ($_SERVER['HTTP_HOST'] ?? '')));
    return $host !== '' && ($host === $own || in_array($host, ns_config()['allowed_hosts'], true));
}

/** Czyści pojedynczą linię (bez znaków nowej linii – ochrona przed wstrzyknięciem nagłówków). */
function ns_line(mixed $value, int $max = 200): string
{
    $value = is_string($value) ? $value : '';
    $value = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $value) ?? '';
    return mb_substr(trim($value), 0, $max);
}

function ns_text(mixed $value, int $max = 5000): string
{
    $value = is_string($value) ? $value : '';
    $value = str_replace(["\r\n", "\r"], "\n", $value);
    $value = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]+/u', '', $value) ?? '';
    return mb_substr(trim($value), 0, $max);
}

function ns_looks_like_spam(string $text): bool
{
    $links = preg_match_all('~(https?://|www\.)~i', $text);
    if ($links > (int) ns_config()['max_links']) {
        return true;
    }
    // Typowe dla spamu znaczniki HTML/BBCode.
    return (bool) preg_match('~(<a\s+href|\[url[=\]]|\[link[=\]])~i', $text);
}

function ns_encode_header(string $text): string
{
    return preg_match('/[^\x20-\x7E]/', $text) ? '=?UTF-8?B?' . base64_encode($text) . '?=' : $text;
}

function ns_format_address(string $email, string $name = ''): string
{
    if ($name === '') {
        return '<' . $email . '>';
    }
    $encoded = preg_match('/[^\x20-\x7E]/', $name) ? ns_encode_header($name) : '"' . addcslashes($name, '"\\') . '"';
    return $encoded . ' <' . $email . '>';
}

/** Wysyła wiadomość tekstową UTF-8. Zwraca true przy powodzeniu. */
function ns_send_mail(string $subject, string $body, string $replyEmail, string $replyName): bool
{
    $cfg = ns_config();
    $domain = substr(strrchr($cfg['from_email'], '@') ?: '@localhost', 1);
    $headers = [
        'Date' => date(DATE_RFC2822),
        'From' => ns_format_address($cfg['from_email'], $cfg['from_name']),
        'Reply-To' => ns_format_address($replyEmail, $replyName),
        'Message-ID' => '<' . bin2hex(random_bytes(12)) . '@' . $domain . '>',
        'MIME-Version' => '1.0',
        'Content-Type' => 'text/plain; charset=UTF-8',
        'Content-Transfer-Encoding' => 'base64',
        'X-Mailer' => 'ZrozumiecDziecko-Formularz',
    ];
    $encodedBody = rtrim(chunk_split(base64_encode(str_replace("\n", "\r\n", $body)), 76, "\r\n"));

    if (!empty($cfg['smtp_host'])) {
        $headers = ['To' => ns_format_address($cfg['recipient'], $cfg['recipient_name']), 'Subject' => ns_encode_header($subject)] + $headers;
        return ns_smtp_send($cfg, $headers, $encodedBody);
    }

    $headerLines = [];
    foreach ($headers as $k => $v) {
        $headerLines[] = $k . ': ' . $v;
    }
    return mail(
        ns_format_address($cfg['recipient'], $cfg['recipient_name']),
        ns_encode_header($subject),
        $encodedBody,
        implode("\r\n", $headerLines),
        '-f' . $cfg['from_email']
    );
}

/** Minimalny klient SMTP (SSL/STARTTLS + AUTH LOGIN), bez zewnętrznych bibliotek. */
function ns_smtp_send(array $cfg, array $headers, string $encodedBody): bool
{
    $secure = strtolower((string) $cfg['smtp_secure']);
    $remote = ($secure === 'ssl' ? 'ssl://' : 'tcp://') . $cfg['smtp_host'] . ':' . (int) $cfg['smtp_port'];
    $context = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true]]);
    $socket = @stream_socket_client($remote, $errno, $errstr, 15, STREAM_CLIENT_CONNECT, $context);
    if (!$socket) {
        error_log('[formularz] SMTP: brak połączenia: ' . $errstr);
        return false;
    }
    stream_set_timeout($socket, 15);

    $read = function () use ($socket): string {
        $data = '';
        while (($line = fgets($socket, 515)) !== false) {
            $data .= $line;
            if (strlen($line) < 4 || $line[3] === ' ') {
                break;
            }
        }
        return $data;
    };
    $cmd = function (string $command, array $ok) use ($socket, $read): bool {
        fwrite($socket, $command . "\r\n");
        $reply = $read();
        if (!in_array((int) substr($reply, 0, 3), $ok, true)) {
            // Logujemy tylko nazwę polecenia – bez danych logowania i treści wiadomości.
            error_log('[formularz] SMTP: ' . (preg_match('/^[A-Z]{4,8}\b/', $command, $m) ? $m[0] : 'dane') . ' -> ' . trim($reply));
            return false;
        }
        return true;
    };

    $helo = 'EHLO ' . (preg_replace('/[^a-z0-9.\-]/i', '', (string) ($_SERVER['SERVER_NAME'] ?? 'localhost')) ?: 'localhost');
    $ok = (int) substr($read(), 0, 3) === 220 && $cmd($helo, [250]);
    if ($ok && $secure === 'tls') {
        $ok = $cmd('STARTTLS', [220])
            && stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT)
            && $cmd($helo, [250]);
    }
    if ($ok && $cfg['smtp_user'] !== '') {
        $ok = $cmd('AUTH LOGIN', [334])
            && $cmd(base64_encode((string) $cfg['smtp_user']), [334])
            && $cmd(base64_encode((string) $cfg['smtp_pass']), [235]);
    }
    $ok = $ok
        && $cmd('MAIL FROM:<' . $cfg['from_email'] . '>', [250])
        && $cmd('RCPT TO:<' . $cfg['recipient'] . '>', [250, 251])
        && $cmd('DATA', [354]);
    if ($ok) {
        $message = '';
        foreach ($headers as $k => $v) {
            $message .= $k . ': ' . $v . "\r\n";
        }
        $message .= "\r\n" . $encodedBody . "\r\n.";
        $ok = $cmd($message, [250]);
    }
    @fwrite($socket, "QUIT\r\n");
    fclose($socket);
    return $ok;
}
