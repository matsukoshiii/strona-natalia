<?php
declare(strict_types=1);
// Wydaje jednorazowy, podpisany token formularza (wymaga JavaScript – większość botów go nie pobiera).
define('NS_API', true);
require __DIR__ . '/lib.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    ns_json(405, ['ok' => false]);
}
ns_json(200, ['ok' => true, 'token' => ns_make_token()]);
