<?php
declare(strict_types=1);
/**
 * Odbiera formularz kontaktowy lub ankietę i wysyła je e-mailem do Natalii.
 * Zabezpieczenia: tylko POST z własnej domeny, jednorazowy podpisany token z minimalnym czasem
 * wypełnienia, ukryte pole-pułapka, limit wysyłek na IP, walidacja pól i filtr linków.
 */
define('NS_API', true);
require __DIR__ . '/lib.php';

mb_internal_encoding('UTF-8');
date_default_timezone_set('Europe/Warsaw');

const NS_MSG_GENERIC = 'Nie udało się wysłać wiadomości. Spróbuj ponownie za chwilę lub napisz bezpośrednio na nataliaszymala1989@gmail.com.';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    ns_json(405, ['ok' => false, 'message' => 'Niedozwolona metoda.']);
}
if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 120000) {
    ns_json(413, ['ok' => false, 'message' => 'Wiadomość jest zbyt długa.']);
}
if (!ns_origin_allowed()) {
    ns_json(403, ['ok' => false, 'message' => NS_MSG_GENERIC]);
}

// Pułapka na boty: pole niewidoczne dla ludzi musi pozostać puste.
// Udajemy sukces, żeby bot nie próbował dalej.
if (ns_line($_POST['website'] ?? '') !== '') {
    ns_json(200, ['ok' => true, 'message' => 'Dziękuję! Wiadomość została wysłana.']);
}

$type = ($_POST['type'] ?? '') === 'ankieta' ? 'ankieta' : 'kontakt';
$name = ns_line($_POST['name'] ?? '', 120);
$email = ns_line($_POST['email'] ?? '', 160);
$phone = ns_line($_POST['phone'] ?? '', 40);
$errors = [];

if (mb_strlen($name) < 2) {
    $errors['name'] = 'Podaj imię (i nazwisko).';
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Podaj poprawny adres e-mail.';
}
if ($phone !== '' && !preg_match('/^[0-9 +()\-]{7,20}$/', $phone)) {
    $errors['phone'] = 'Podaj poprawny numer telefonu lub zostaw pole puste.';
}
if (($_POST['consent'] ?? '') !== 'tak') {
    $errors['consent'] = 'Zaznacz zgodę na kontakt w sprawie wiadomości.';
}

$stamp = date('d.m.Y H:i');
if ($type === 'kontakt') {
    $topics = ['Konsultacja online', 'Proces „Całe dziecko”', 'Pytanie o współpracę', 'Inne'];
    $topic = ns_line($_POST['topic'] ?? '', 80);
    if (!in_array($topic, $topics, true)) {
        $topic = 'Inne';
    }
    $message = ns_text($_POST['message'] ?? '', 4000);
    if (mb_strlen($message) < 10) {
        $errors['message'] = 'Napisz kilka słów (min. 10 znaków).';
    } elseif (ns_looks_like_spam($message)) {
        $errors['message'] = 'Wiadomość zawiera zbyt wiele linków. Usuń je i spróbuj ponownie.';
    }
    $subject = 'Nowa wiadomość ze strony: ' . $topic;
    $body = "Nowa wiadomość z formularza kontaktowego\n"
        . "========================================\n\n"
        . "Imię i nazwisko: $name\n"
        . "E-mail:          $email\n"
        . 'Telefon:         ' . ($phone !== '' ? $phone : '(nie podano)') . "\n"
        . "Temat:           $topic\n"
        . "Data:            $stamp\n\n"
        . "Wiadomość:\n----------\n$message\n\n"
        . "----------\nAby odpowiedzieć, kliknij „Odpowiedz” – wiadomość trafi bezpośrednio do nadawcy.\n";
} else {
    $answers = json_decode((string) ($_POST['answers'] ?? ''), true);
    if (!is_array($answers) || count($answers) === 0 || count($answers) > 120) {
        $errors['answers'] = 'Nie udało się odczytać odpowiedzi ankiety.';
        $answers = [];
    }
    $lines = [];
    $filled = 0;
    $total = 0;
    $lastSection = null;
    foreach ($answers as $row) {
        if (!is_array($row) || count($row) !== 3) {
            continue;
        }
        [$section, $question, $answer] = [ns_line($row[0], 120), ns_line($row[1], 300), ns_text($row[2], 4000)];
        if ($section !== $lastSection) {
            $lines[] = "\n" . mb_strtoupper($section) . "\n" . str_repeat('-', min(60, mb_strlen($section)));
            $lastSection = $section;
        }
        $lines[] = $question . "\n  " . ($answer !== '' ? str_replace("\n", "\n  ", $answer) : '(pominięto)');
        $total += mb_strlen($answer);
        if ($answer !== '') {
            $filled++;
        }
    }
    if (!$errors && $filled < 3) {
        $errors['answers'] = 'Uzupełnij przynajmniej kilka odpowiedzi przed wysłaniem.';
    }
    if ($total > 60000) {
        $errors['answers'] = 'Odpowiedzi są zbyt długie. Skróć je lub pobierz plik i prześlij go mailem.';
    }
    $subject = 'Ankieta przed konsultacją – ' . $name;
    $body = "Ankieta przed konsultacją (wysłana ze strony)\n"
        . "=============================================\n\n"
        . "Rodzic/opiekun: $name\n"
        . "E-mail:         $email\n"
        . 'Telefon:        ' . ($phone !== '' ? $phone : '(nie podano)') . "\n"
        . "Data:           $stamp\n"
        . "Uzupełniono:    $filled z " . count($answers) . " pytań\n"
        . implode("\n\n", $lines) . "\n\n"
        . "----------\nAby odpowiedzieć, kliknij „Odpowiedz” – wiadomość trafi bezpośrednio do rodzica.\n";
}

if ($errors) {
    ns_json(422, ['ok' => false, 'message' => 'Popraw zaznaczone pola.', 'errors' => $errors]);
}

// Token sprawdzamy po walidacji, żeby poprawienie pola nie wymagało nowego tokenu.
$tokenError = ns_check_token((string) ($_POST['token'] ?? ''));
if ($tokenError === 'too_fast') {
    ns_json(429, ['ok' => false, 'message' => 'Formularz został wysłany zbyt szybko. Odczekaj kilka sekund i spróbuj ponownie.', 'retry' => true]);
}
if ($tokenError !== '') {
    ns_json(400, ['ok' => false, 'message' => 'Sesja formularza wygasła. Spróbuj wysłać ponownie.', 'retry' => true]);
}

if (ns_rate_limited()) {
    ns_json(429, ['ok' => false, 'message' => 'Wysłano już kilka wiadomości. Spróbuj ponownie później lub napisz bezpośrednio na nataliaszymala1989@gmail.com.']);
}

if (!ns_send_mail($subject, $body, $email, $name)) {
    error_log('[formularz] Wysyłka nie powiodła się (' . $type . ').');
    ns_json(500, ['ok' => false, 'message' => NS_MSG_GENERIC]);
}

ns_json(200, [
    'ok' => true,
    'message' => $type === 'ankieta'
        ? 'Dziękuję! Ankieta została wysłana do Natalii. Odpowiem na podany adres e-mail.'
        : 'Dziękuję! Wiadomość została wysłana. Odpowiem najszybciej, jak to możliwe.',
]);
