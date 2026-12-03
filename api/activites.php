<?php

require __DIR__ . '/db.php';
require __DIR__ . '/outils.php';

$request = "SELECT id_activite, intitule, date_activite, heure_debut, heure_fin, format
            FROM activite
            WHERE date_activite >= CURRENT_DATE AND statut != 'annulee'
            ORDER BY date_activite, heure_debut";

$resultat = connexion()->query($request);/* on ne fait pas prepare() ici car la requête ne contient aucune saisie de l'utilisateur*/
$activites = $resultat->fetchAll();
repondre_json($activites);
