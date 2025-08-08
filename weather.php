<?php
ob_start();

ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

$city = isset($_GET['city']) ? trim($_GET['city']) : '';
if (empty($city)) {
    echo json_encode([
        'success' => false,
        'error' => 'Şehir adı girin.'
    ]);
    exit;
}

if (!preg_match('/^[a-zA-ZğüşöçİĞÜŞÖÇ\s\-\.]+$/u', $city)) {
    echo json_encode([
        'success' => false,
        'error' => 'Geçersiz şehir adı.'
    ]);
    exit;
}

$apiKey = '7Da4uS37CUfM1zYheC0ux0:6cozGvQ6hM7hEOAgH1I4L6';
$url = "https://api.collectapi.com/weather/getWeather?data.lang=tr&data.city=" . urlencode($city);

$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'Content-Type: application/json',
    'Authorization: apikey ' . $apiKey
]);
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 10);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlError = curl_error($ch);
curl_close($ch);

if ($response === false) {
    echo json_encode([
        'success' => false,
        'error' => 'API bağlantı hatası: ' . $curlError
    ]);
    exit;
}

if ($httpCode !== 200) {
    echo json_encode([
        'success' => false,
        'error' => "API $httpCode hatası döndürdü"
    ]);
    exit;
}

$data = json_decode($response, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    echo json_encode([
        'success' => false,
        'error' => 'Geçersiz JSON yanıtı: ' . json_last_error_msg()
    ]);
    exit;
}

if (isset($data['success']) && $data['success'] && !empty($data['result'])) {
    $results = $data['result'];
    $weatherList = [];

    $dayNames = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

    foreach ($results as $result) {
        $dateStr = $result['date'];
        try {
            $dateObj = new DateTime($dateStr);
            $formattedDate = $dateObj->format('d.m');
            $dayOfWeek = $dateObj->format('N') - 1;
            $dayName = $dayNames[$dayOfWeek];
        } catch (Exception $e) {
            $formattedDate = $result['day'] ?? '?';
            $dayName = '';
        }

        $mainCondition = mapStatusToCondition($result['description']);

        // DÜZELTME: Hissedilen sıcaklık için doğru alan kullanıldı
        $weatherList[] = [
            'city' => mb_convert_case($city, MB_CASE_TITLE, "UTF-8"),
            'date' => $formattedDate,
            'dayName' => $dayName,
            'temperature' => isset($result['degree']) ? round($result['degree']) : 0,
            'feelsLike' => isset($result['feels']) ? round($result['feels']) : (isset($result['degree']) ? round($result['degree']) : 0),
            'description' => $result['description'] ?? '',
            'humidity' => $result['humidity'] ?? null,
            'windSpeed' => isset($result['wind']) && is_numeric($result['wind']) ? round($result['wind']) : null,
            'nightTemp' => isset($result['night']) ? round($result['night']) : null,
            'maxTemp' => isset($result['max']) ? round($result['max']) : (isset($result['degree']) ? round($result['degree']) : 0),
            'minTemp' => isset($result['min']) ? round($result['min']) : (isset($result['degree']) ? round($result['degree']) : 0),
            'mainCondition' => $mainCondition
        ];
    }

    ob_end_clean();
    echo json_encode([
        'success' => true,
        'data' => $weatherList
    ]);

} else {
    $errorMessage = 'Hava durumu alınamadı.';
    if (isset($data['error'])) $errorMessage = $data['error'];
    elseif (isset($data['message'])) $errorMessage = $data['message'];
    elseif (isset($data['err']['message'])) $errorMessage = $data['err']['message'];

    ob_end_clean();
    echo json_encode([
        'success' => false,
        'error' => $errorMessage
    ]);
}

function mapStatusToCondition($description) {
    $description = strtolower($description);

    if (strpos($description, 'açık') !== false || strpos($description, 'güneşli') !== false) return 'clear';
    if (strpos($description, 'parçalı bulutlu') !== false) return 'partly-cloudy';
    if (strpos($description, 'bulutlu') !== false) return 'cloudy';
    if (strpos($description, 'yağmur') !== false) return 'rainy';
    if (strpos($description, 'fırtına') !== false || strpos($description, 'gök gürültülü') !== false) return 'stormy';
    if (strpos($description, 'kar') !== false) return 'snowy';
    if (strpos($description, 'rüzgar') !== false) return 'windy';
    if (strpos($description, 'sis') !== false || strpos($description, 'pus') !== false) return 'foggy';
    return 'cloudy';
}
?>