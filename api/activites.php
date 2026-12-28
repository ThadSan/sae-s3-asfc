<?php
// Liste des activités (avec filtres) et détail d'une activité
// pas de require ici : index.php a déjà chargé db.php et outils.php

// SELECT commun à la liste et au détail
// lieu et thématique sont facultatifs (activité en visio) : LEFT JOIN
// places restantes = capacité max - nombre d'inscrits (statut 'inscrit' uniquement)
$select = "SELECT a.id_activite, a.intitule, a.date_activite, a.heure_debut, a.heure_fin,
                  a.format, a.statut, a.description, a.capacite_max,
                  t.libelle AS type,
                  th.libelle AS thematique,
                  l.nom_salle, l.adresse AS adresse_lieu,
                  a.capacite_max - (SELECT COUNT(*)
                                    FROM inscription i
                                    WHERE i.id_activite = a.id_activite
                                      AND i.statut_inscription = 'inscrit') AS places_restantes
           FROM activite a
           JOIN type_activite t ON t.id_type = a.id_type
           LEFT JOIN thematique th ON th.id_thematique = a.id_thematique
           LEFT JOIN lieu l ON l.id_lieu = a.id_lieu";

if ($id !== null) {
    // ---------- GET /api/activites/{id} : détail 
    if (!ctype_digit($id)) {
        // un id qui n'est pas un nombre ne peut pas exister
        erreur(404, 'Activité introuvable');
    } else {
        $requete = connexion()->prepare($select . " WHERE a.id_activite = :id");
        $requete->execute(['id' => $id]);
        $activite = $requete->fetch();

        if ($activite === false) {
            erreur(404, 'Activité introuvable');
        } else {
            repondre_json($activite);
        }
    }
} else {
    // ---------- GET /api/activites : liste (+ filtres facultatifs) 
    $conditions = ["a.date_activite >= CURRENT_DATE", "a.statut != 'annulee'"];
    $parametres = [];
    $message_erreur = null;

    // filtre ?type=... (on l'ajoute seulement s'il est présent et non vide)
    if (isset($_GET['type']) && $_GET['type'] !== '') {
        if (ctype_digit($_GET['type'])) {
            $conditions[] = "a.id_type = :type";
            $parametres['type'] = $_GET['type'];
        } else {
            $message_erreur = 'Le filtre type doit être un nombre';
        }
    }

    // filtre ?thematique=...
    if (isset($_GET['thematique']) && $_GET['thematique'] !== '') {
        if (ctype_digit($_GET['thematique'])) {
            $conditions[] = "a.id_thematique = :thematique";
            $parametres['thematique'] = $_GET['thematique'];
        } else {
            $message_erreur = 'Le filtre thematique doit être un nombre';
        }
    }

    if ($message_erreur !== null) {
        erreur(400, $message_erreur);
    } else {
        // prepare() + execute() car ici les filtres viennent de l'utilisateur
        $requete = connexion()->prepare(
            $select . " WHERE " . implode(' AND ', $conditions) .
            " ORDER BY a.date_activite, a.heure_debut"
        );
        $requete->execute($parametres);
        repondre_json($requete->fetchAll());
    }
}