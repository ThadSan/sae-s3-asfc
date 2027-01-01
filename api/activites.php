<?php

$pdo = connexion();
$estConnecte = isset($_SESSION['benevole']);

$select = "SELECT a.id_activite, a.intitule, a.date_activite, a.heure_debut, a.heure_fin,
                  a.format, a.statut, a.description, a.capacite_max,
                  a.nb_benevoles_requis, a.materiel_necessaire, a.lien_visio,
                  a.id_type, a.id_thematique, a.id_lieu, a.id_referent,
                  t.libelle AS type,
                  th.libelle AS thematique,
                  l.nom_salle, l.adresse AS adresse_lieu,
                  (SELECT COUNT(*) FROM inscription i
                   WHERE i.id_activite = a.id_activite AND i.statut_inscription = 'inscrit') AS nb_inscrits,
                  (SELECT COUNT(*) FROM affectation af
                   WHERE af.id_activite = a.id_activite) AS nb_benevoles_affectes
           FROM activite a
           JOIN type_activite t ON t.id_type = a.id_type
           LEFT JOIN thematique th ON th.id_thematique = a.id_thematique
           LEFT JOIN lieu l ON l.id_lieu = a.id_lieu";

$conditionVisible = $estConnecte ? "TRUE" : "a.statut != 'annulee'";

function preparer_activite($activite, $estConnecte)
{
    foreach (['id_activite', 'capacite_max', 'nb_inscrits', 'nb_benevoles_affectes'] as $cle) {
        $activite[$cle] = (int)$activite[$cle];
    }
    foreach (['id_type', 'id_thematique', 'id_lieu', 'id_referent', 'nb_benevoles_requis'] as $cle) {
        $activite[$cle] = $activite[$cle] === null ? null : (int)$activite[$cle];
    }
    $activite['places_restantes'] = max(0, $activite['capacite_max'] - $activite['nb_inscrits']);

    if (!$estConnecte) {
        unset($activite['lien_visio']);
    }
    return $activite;
}

if ($id !== null) {

    if (!ctype_digit($id)) {
        erreur(400, "Identifiant d'activité invalide");
    }
    if (strlen($id) > 9) {
        erreur(404, 'Activité introuvable');
    }

    $requete = $pdo->prepare($select . " WHERE a.id_activite = :id AND " . $conditionVisible);
    $requete->execute(['id' => $id]);
    $activite = $requete->fetch();

    if ($activite === false) {
        erreur(404, 'Activité introuvable');
    }
    repondre_json(preparer_activite($activite, $estConnecte));
}

$conditions = ["a.date_activite >= CURRENT_DATE", $conditionVisible];
$parametres = [];

if (isset($_GET['type']) && $_GET['type'] !== '') {
    if (!ctype_digit($_GET['type']) || strlen($_GET['type']) > 9) {
        erreur(400, 'Le filtre type doit être un nombre');
    }
    $conditions[] = "a.id_type = :type";
    $parametres['type'] = $_GET['type'];
}

if (isset($_GET['thematique']) && $_GET['thematique'] !== '') {
    if (!ctype_digit($_GET['thematique']) || strlen($_GET['thematique']) > 9) {
        erreur(400, 'Le filtre thematique doit être un nombre');
    }
    $conditions[] = "a.id_thematique = :thematique";
    $parametres['thematique'] = $_GET['thematique'];
}

$requete = $pdo->prepare(
    $select . " WHERE " . implode(' AND ', $conditions) . " ORDER BY a.date_activite, a.heure_debut"
);
$requete->execute($parametres);

$activites = [];
foreach ($requete->fetchAll() as $activite) {
    $activites[] = preparer_activite($activite, $estConnecte);
}
repondre_json($activites);