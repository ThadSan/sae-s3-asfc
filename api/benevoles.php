<?php
exiger_connexion();
$pdo = connexion();

// 1. Récupérer tous les bénévoles avec les vraies colonnes de la table
$sqlBenevoles = "SELECT id_benevole, nom, prenom, email, date_arrivee, adresse, telephone, centres_interet
                 FROM benevole
                 ORDER BY nom, prenom";
$stmtBen = $pdo->query($sqlBenevoles);
$benevoles = $stmtBen->fetchAll();

// 2. Récupérer leurs disponibilités par activité (table disponibilite + intitulé de l'activité)
$sqlDispos = "SELECT d.id_benevole, d.id_activite, a.intitule AS activite, d.reponse, d.date_saisie
              FROM disponibilite d
              JOIN activite a ON d.id_activite = a.id_activite
              ORDER BY d.id_benevole, d.id_activite";
$stmtDispos = $pdo->query($sqlDispos);
$toutesDispos = $stmtDispos->fetchAll();

// 3. Associer à chaque bénévole son tableau de disponibilités
foreach ($benevoles as &$benevole) {
    $benevole['disponibilites'] = [];
    foreach ($toutesDispos as $dispo) {
        if ($dispo['id_benevole'] === $benevole['id_benevole']) {
            unset($dispo['id_benevole']);
            $benevole['disponibilites'][] = $dispo;
        }
    }
}
unset($benevole);

repondre_json($benevoles);