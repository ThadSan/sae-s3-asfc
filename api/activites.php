<?php

/* GET /api/activites : les activites a venir (pas les annulees)
   on renvoie aussi le type, la thematique, le lieu et les places restantes pour la page "nos ateliers" */

$request = "SELECT a.id_activite, a.intitule, a.date_activite, a.heure_debut, a.heure_fin, a.format,
                   a.statut, a.description, a.capacite_max,
                   t.libelle AS type_activite,
                   th.libelle AS thematique,
                   l.nom_salle AS lieu, l.adresse AS adresse_lieu,
                   a.capacite_max - (SELECT COUNT(*) FROM inscription i
                                     WHERE i.id_activite = a.id_activite
                                       AND i.statut_inscription = 'inscrit') AS places_restantes
            FROM activite a
            JOIN type_activite t ON t.id_type = a.id_type
            LEFT JOIN thematique th ON th.id_thematique = a.id_thematique
            LEFT JOIN lieu l ON l.id_lieu = a.id_lieu
            WHERE a.date_activite >= CURRENT_DATE AND a.statut NOT IN ('annulee', 'terminee')
            ORDER BY a.date_activite, a.heure_debut";

$resultat = connexion()->query($request);/* on ne fait pas prepare() ici car la requête ne contient aucune saisie de l'utilisateur*/
$activites = $resultat->fetchAll();

/* pdo renvoie les nombres en texte avec postgres : on les remet en entiers pour le js */
foreach ($activites as &$activite) {
    $activite['id_activite'] = (int)$activite['id_activite'];
    $activite['capacite_max'] = (int)$activite['capacite_max'];
    $activite['places_restantes'] = max(0, (int)$activite['places_restantes']);
}
unset($activite);

repondre_json($activites);
