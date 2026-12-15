<?php
/**
 * Ustawienia wysyłki formularzy (kontakt + ankieta).
 *
 * Hasło do skrzynki SMTP NIE trafia do repozytorium. Na serwerze utwórz plik
 * api/config.local.php (wzór: api/config.local.example.php) i wpisz tam hasło.
 * Wartości z config.local.php nadpisują te poniżej.
 */
$config = [
    // Gdzie trafiają wiadomości z formularzy.
    'recipient'      => 'nataliaszymala1989@gmail.com',
    'recipient_name' => 'Natalia Szymala',

    // Nadawca techniczny – skrzynka w domenie strony (załóż ją w panelu dhosting).
    // Odpowiedź („Odpowiedz”) trafia do osoby, która wypełniła formularz.
    'from_email'     => 'formularz@zrozumiecdziecko.pl',
    'from_name'      => 'Strona ZrozumiecDziecko.pl',

    // Domeny, z których wolno wysyłać formularz (ochrona przed wysyłką z obcych stron).
    'allowed_hosts'  => ['zrozumiecdziecko.pl', 'www.zrozumiecdziecko.pl', 'localhost', '127.0.0.1'],

    // SMTP – zalecane (lepsza dostarczalność do Gmaila). Puste 'smtp_host' = funkcja mail() serwera.
    'smtp_host'      => '',            // np. 'mail.zrozumiecdziecko.pl' lub serwer podany w panelu dhosting
    'smtp_port'      => 465,           // 465 = SSL, 587 = STARTTLS
    'smtp_secure'    => 'ssl',         // 'ssl' albo 'tls'
    'smtp_user'      => 'formularz@zrozumiecdziecko.pl',
    'smtp_pass'      => '',

    // Antyspam.
    'min_seconds'    => 4,             // minimalny czas od wczytania formularza do wysyłki
    'max_token_age'  => 7200,          // token formularza ważny 2 godziny
    'limit_short'    => [3, 600],      // maks. 3 wiadomości z jednego IP na 10 minut
    'limit_daily'    => [10, 86400],   // maks. 10 wiadomości z jednego IP na dobę
    'max_links'      => 2,             // więcej linków w treści = spam
];

$local = __DIR__ . '/config.local.php';
if (is_file($local)) {
    $override = require $local;
    if (is_array($override)) {
        $config = array_replace($config, $override);
    }
}
return $config;
