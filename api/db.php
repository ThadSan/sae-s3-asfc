<?php

    function connexion()
    {
        static $pdo = null;
        if ($pdo !== null) {
            return $pdo;
        }
        else {

            $tab = require __DIR__ . '/config.php';
            $dsn = 'pgsql:host=' . $tab['db']['host'] . ';dbname=' . $tab['db']['dbname'];

            try {
                $pdo = new PDO($dsn, $tab['db']['user'], $tab['db']['password'], [
                        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                ]);
            } catch (PDOException $e) {
                http_response_code(500);
                header('Content-Type: application/json; charset=utf-8');
                echo json_encode(['erreur' => $message]);
                exit;
            }
        }

        return $pdo;
    }
