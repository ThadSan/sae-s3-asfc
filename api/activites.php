<?php
$pdo = connexion();
$estConnecte = isset($_SESSION['benevole']);

// Détail d'une activité précise : GET /api/activites/{id}
if (!empty($id)) {
    if (!ctype_digit((string)$id)) {
        erreur(400, "Identifiant d'activité invalide.");
    }

    $sql = "SELECT
              a.id_activite,
              a.intitule,
              a.date_activite,
              a.heure_debut,
              a.heure_fin,
              a.format,
              a.statut,
              a.capacite_max,
              a.nb_benevoles_requis,
              a.id_type,
              a.id_thematique,
              a.id_referent,
              a.id_lieu,
              a.lien_visio,
              a.materiel_necessaire,
              a.description,
              (SELECT COUNT(*) FROM inscription i WHERE i.id_activite = a.id_activite AND i.statut_inscription = 'inscrit') AS nb_inscrits,
              (SELECT COUNT(*) FROM affectation af WHERE af.id_activite = a.id_activite) AS nb_benevoles_affectes
            FROM activite a
            WHERE a.id_activite = ?";

    $stmt = $pdo->prepare($sql);
    $stmt->execute([$id]);
    $activite =$stmt->fetch();

    if (!$activite) {
        erreur(404, "Activité introuvable.");
    }

    repondre_json($activite);
}

// Liste des activités à venir : GET /api/activites
$where =$estConnecte
    ? "WHERE a.date_activite >= CURRENT_DATE"
    : "WHERE a.date_activite >= CURRENT_DATE AND a.statut != 'annulee'";

$request = "SELECT
              a.id_activite,
              a.intitule,
              a.date_activite,
              a.heure_debut,
              a.heure_fin,
              a.format,
              a.statut,
              a.capacite_max,
              a.nb_benevoles_requis,
              a.id_type,
              a.id_thematique,
              a.id_referent,
              a.id_lieu,
              a.lien_visio,
              a.materiel_necessaire,
              a.description,
              (SELECT COUNT(*) FROM inscription i WHERE i.id_activite = a.id_activite AND i.statut_inscription = 'inscrit') AS nb_inscrits,
              (SELECT COUNT(*) FROM affectation af WHERE af.id_activite = a.id_activite) AS nb_benevoles_affectes
            FROM activite a
            $where
            ORDER BY a.date_activite, a.heure_debut";

$resultat = $pdo->query($request);
$activites =$resultat->fetchAll();
repondre_json($activites);