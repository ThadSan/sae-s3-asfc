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
                erreur(500, 'Base de données indisponible');
            }
        }

        return $pdo;
    }
