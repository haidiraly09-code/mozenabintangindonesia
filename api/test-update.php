<?php
require_once 'config.php';
global $conn;

// Check if connection exists
if (!$conn) {
    echo json_encode(["error" => "No database connection"]);
    exit;
}

// Check if art table exists
$tables_result = $conn->query("SHOW TABLES LIKE 'art'");
if (!$tables_result) {
    echo json_encode(["error" => "Can't query tables: " . $conn->error]);
    exit;
}

if ($tables_result->num_rows === 0) {
    echo json_encode(["error" => "art table does not exist. Run setup-db.php first"]);
    exit;
}

// Get table structure
$struct_result = $conn->query("DESCRIBE art");
if (!$struct_result) {
    echo json_encode(["error" => "Can't describe table: " . $conn->error]);
    exit;
}

$columns = [];
while ($col = $struct_result->fetch_assoc()) {
    $columns[] = $col['Field'];
}

// Get sample data
$sql = "SELECT * FROM art LIMIT 1";
$result = $conn->query($sql);

if (!$result) {
    echo json_encode([
        "status" => "warning",
        "message" => "art table exists but query failed",
        "columns" => $columns,
        "error" => $conn->error
    ]);
    exit;
}

$row = $result->fetch_assoc();

echo json_encode([
    "status" => "success",
    "table_structure" => $columns,
    "sample_data" => $row,
    "expected_bind_param" => "sssssisi"
]);
?>
