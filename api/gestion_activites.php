<?php
exiger_connexion();
$pdo = connexion();

// Vérifie que les informations saisies respectent les règles de l'association
function valider_donnees_activite(array $donnees): void
{
    if ((int)$donnees['capacite_max'] <= 0) {
        erreur(400, "La capacité maximale doit être supérieure à 0.");
    }
    if (!in_array($donnees['format'], ['sur_place', 'visio', 'hybride'])) {
        erreur(400, "Format invalide ('sur_place', 'visio' ou 'hybride').");
    }
    if ($donnees['format'] === 'visio' && !empty($donnees['id_lieu'])) {
        erreur(400, "Une activité en visio ne doit pas avoir de lieu.");
    }
    if ($donnees['format'] !== 'visio' && empty($donnees['id_lieu'])) {
        erreur(400, "Un lieu est obligatoire pour une activité sur place ou hybride.");
    }
}

// Rassemble toutes les informations dans le bon ordre pour les enregistrer en base
function preparer_parametres_activite(array $donnees, string $statut): array
{
    return [
        $donnees['intitule'],
        $donnees['date_activite'],
        $donnees['heure_debut'],
        $donnees['heure_fin'],
        $donnees['capacite_max'],
        $donnees['format'],
        $statut,
        $donnees['description'] ?? null,
        $donnees['nb_benevoles_requis'] ?? null,
        $donnees['lien_visio'] ?? null,
        $donnees['materiel_necessaire'] ?? null,
        $donnees['id_type'],
        $donnees['id_referent'],
        $donnees['format'] === 'visio' ? null : ($donnees['id_lieu'] ?? null),
        $donnees['id_thematique'] ?? null
    ];
}

// Création d'une nouvelle activité
if ($methode === 'POST') {
    $data = lire_json();

    // On s'assure qu'aucune information essentielle ne manque
    $obligatoires = ['intitule', 'date_activite', 'heure_debut', 'heure_fin', 'capacite_max', 'format', 'id_type', 'id_referent'];
    foreach ($obligatoires as $champ) {
        if (empty($data[$champ])) {
            erreur(400, "Le champ '$champ' est obligatoire.");
        }
    }

    valider_donnees_activite($data);

    try {
        $sql = "INSERT INTO activite (
                    intitule, date_activite, heure_debut, heure_fin, capacite_max,
                    format, statut, description, nb_benevoles_requis, lien_visio,
                    materiel_necessaire, id_type, id_referent, id_lieu, id_thematique
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                RETURNING id_activite";

        $stmt = $pdo->prepare($sql);
        $stmt->execute(preparer_parametres_activite($data, 'prevue'));

        repondre_json([
            'message' => 'Activité créée avec succès',
            'id_activite' => $stmt->fetchColumn()
        ], 201);

    } catch (PDOException $e) {
        erreur(400, "Impossible de créer l'activité (vérifiez les données ou les identifiants).");
    }
}

// Modification ou annulation d'une activité existante
if ($methode === 'PUT') {
    if (empty($id) || !ctype_digit((string)$id)) {
        erreur(400, "L'identifiant de l'activité est manquant ou invalide.");
    }

    $data = lire_json();

    // On cherche l'activité actuelle dans la base
    $stmtCheck = $pdo->prepare("SELECT * FROM activite WHERE id_activite = ?");
    $stmtCheck->execute([$id]);
    $actuelle = $stmtCheck->fetch();

    if (!$actuelle) {
        erreur(404, "Activité introuvable.");
    }

    // On garde les anciennes informations et on remplace seulement celles qui ont été modifiées
    $fusion = array_merge($actuelle, $data);
    if ($fusion['format'] === 'visio') {
        $fusion['id_lieu'] = null;
    }

    if (!empty($data['statut'])) {
        $statut = $data['statut'];
    } elseif ($actuelle['statut'] === 'annulee') {
        $statut = 'annulee';
    } else {
        $statut = 'modifiee';
    }

    if (!in_array($statut, ['prevue', 'modifiee', 'annulee', 'terminee'])) {
        erreur(400, "Statut invalide ('prevue', 'modifiee', 'annulee' ou 'terminee').");
    }

    valider_donnees_activite($fusion);

    try {
        $sql = "UPDATE activite SET
                    intitule = ?, date_activite = ?, heure_debut = ?, heure_fin = ?,
                    capacite_max = ?, format = ?, statut = ?, description = ?,
                    nb_benevoles_requis = ?, lien_visio = ?, materiel_necessaire = ?,
                    id_type = ?, id_referent = ?, id_lieu = ?, id_thematique = ?
                WHERE id_activite = ?";

        $params = preparer_parametres_activite($fusion, $statut);
        $params[] = $id;

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        // Si l'activité passe à annulée, on garde une trace et on prévient tout le monde
        if ($statut === 'annulee' && $actuelle['statut'] !== 'annulee') {
            $stmtHist = $pdo->prepare(
                "INSERT INTO historique_modif (date_modification, element_modifie, motif, id_activite)
                 VALUES (CURRENT_DATE, 'statut', ?, ?)"
            );
            $stmtHist->execute([$data['motif'] ?? 'Annulation de l\'activité', $id]);

            $stmtPart = $pdo->prepare("SELECT id_participant FROM inscription WHERE id_activite = ? AND statut_inscription = 'inscrit'");
            $stmtPart->execute([$id]);
            $stmtNotifPart = $pdo->prepare("INSERT INTO notification (objet, canal, date_envoi, id_participant, id_activite) VALUES (?, 'mail', CURRENT_DATE, ?, ?)");
            foreach ($stmtPart->fetchAll() as $p) {
                $stmtNotifPart->execute(["Annulation : " . $fusion['intitule'], $p['id_participant'], $id]);
            }

            $stmtBen = $pdo->prepare("SELECT id_benevole FROM affectation WHERE id_activite = ?");
            $stmtBen->execute([$id]);
            $stmtNotifBen = $pdo->prepare("INSERT INTO notification (objet, canal, date_envoi, id_benevole, id_activite) VALUES (?, 'mail', CURRENT_DATE, ?, ?)");
            foreach ($stmtBen->fetchAll() as $b) {
                $stmtNotifBen->execute(["Annulation activité : " . $fusion['intitule'], $b['id_benevole'], $id]);
            }
        }

        repondre_json(['message' => 'Activité mise à jour avec succès']);

    } catch (PDOException $e) {
        erreur(400, "Erreur lors de la mise à jour de l'activité.");
    }
}