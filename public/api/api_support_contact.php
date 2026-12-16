<?php
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$cfgPath = __DIR__ . '/config_support_contact.json';
$default = ['whatsapp' => '', 'name' => 'Developer Sales Force'];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $raw = file_get_contents('php://input');
    $input = json_decode($raw, true) ?: $_POST;
    $wa = preg_replace('/[^0-9]/', '', (string)($input['whatsapp'] ?? ''));
    if (strpos($wa, '0') === 0) $wa = '62' . substr($wa, 1);
    elseif (strpos($wa, '8') === 0) $wa = '628' . substr($wa, 1);
    $name = trim((string)($input['name'] ?? 'Developer Sales Force'));

    $data = ['whatsapp' => $wa, 'name' => $name ?: 'Developer Sales Force', 'updated_at' => date('Y-m-d H:i:s')];
    @file_put_contents($cfgPath, json_encode($data, JSON_PRETTY_PRINT));
    echo json_encode(['ok' => true, 'data' => $data]);
    exit;
}

$data = $default;
if (file_exists($cfgPath)) {
    $parsed = json_decode(@file_get_contents($cfgPath), true);
    if (is_array($parsed)) $data = array_merge($default, $parsed);
}
echo json_encode(['ok' => true, 'whatsapp' => $data['whatsapp'], 'name' => $data['name']]);
