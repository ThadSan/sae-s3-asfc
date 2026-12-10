<?php
exiger_connexion();
$pdo = connexion();

// 1. Récupérer tous les bénévoles + savoir s'ils ont un rôle de responsable/bureau
$sqlBenevoles = "SELECT
                    b.id_benevole,
                    b.nom,
                    b.prenom,
                    b.email,
                    b.date_arrivee,
                    b.adresse,
                    b.telephone,
                    b.centres_interet,
                    EXISTS (
                        SELECT 1
                        FROM compte c
                        JOIN a_pour_role apr ON c.id_compte = apr.id_compte
                        JOIN role r ON apr.id_role = r.id_role
                        WHERE c.id_benevole = b.id_benevole
                          AND r.libelle IN ('presidente', 'responsable_ateliers', 'responsable_formations', 'tresorier')
                    ) AS est_responsable
                 FROM benevole b
                 ORDER BY b.nom, b.prenom";
$stmtBen = $pdo->query($sqlBenevoles);
$benevoles = $stmtBen->fetchAll();

// 2. Récupérer leurs disponibilités par activité
$sqlDispos = "SELECT d.id_benevole, d.id_activite, a.intitule AS activite, d.reponse, d.date_saisie
              FROM disponibilite d
              JOIN activite a ON d.id_activite = a.id_activite
              ORDER BY d.id_benevole, d.id_activite";
$stmtDispos = $pdo->query($sqlDispos);
$toutesDispos = $stmtDispos->fetchAll();

// 3. Récupérer leurs affectations à venir
$sqlAffectations = "SELECT af.id_benevole, af.id_activite, af.role, af.tache, a.intitule, a.date_activite
                    FROM affectation af
                    JOIN activite a ON af.id_activite = a.id_activite
                    WHERE a.date_activite >= CURRENT_DATE AND a.statut != 'annulee'
                    ORDER BY a.date_activite, a.heure_debut";
$stmtAff = $pdo->query($sqlAffectations);
$toutesAffectations = $stmtAff->fetchAll();

// 4. Associer disponibilités et affectations à chaque bénévole
foreach ($benevoles as &$benevole) {
    $benevole['est_responsable'] = ($benevole['est_responsable'] === true || $benevole['est_responsable'] === 't');
    $benevole['disponibilites'] = [];
    $benevole['affectations'] = [];

    foreach ($toutesDispos as $dispo) {
        if ($dispo['id_benevole'] === $benevole['id_benevole']) {
            unset($dispo['id_benevole']);
            $benevole['disponibilites'][] = $dispo;
        }
    }

    foreach ($toutesAffectations as $aff) {
        if ($aff['id_benevole'] === $benevole['id_benevole']) {
            unset($aff['id_benevole']);
            $benevole['affectations'][] = $aff;
        }
    }
}
unset($benevole);

repondre_json($benevoles);