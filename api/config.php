<?php
    $env = __DIR__ . '/../.env';
    if (file_exists($env)) {
        $lignes = file($env, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        foreach ($lignes as $ligne) {
            $ligne = trim($ligne);
            /* en gros c pour ignorer les commentaires*/
            if (str_starts_with($ligne, '#')) {
                continue;
            }

            if (str_contains($ligne, '=')) {
                [$cle, $valeur] = explode('=', $ligne, 2);

                $cle = trim($cle);
                $valeur = trim($valeur, " \t\n\r\0\x0B\"'");

                /* si la variable existe deja (Docker) on ne l'ecrase pas */
                if (getenv($cle) === false) {
                    putenv("$cle=$valeur");
                }
            }
        }
    }

    return[
        'db' => [
            'host' => getenv('DB_HOST') ?: 'localhost',
            'dbname' => getenv('DB_NAME'),
            'user' => getenv('DB_USER'),
            'password' => getenv('DB_PASSWORD'),
        ]

    ];
