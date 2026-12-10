<?php
/* POST, GET et DELETE /api/connexion : se connecter, savoir qui est connecte, se deconnecter
   pas de require ici : index.php charge deja db.php et outils.php, et $methode vient de lui */

if ($methode === 'POST') {
    $donnees = lire_json();

    /* is_string() evite une erreur PHP si on recoit autre chose que du texte (un tableau par ex) */
    $identifiant = is_string($donnees['identifiant'] ?? null) ? trim($donnees['identifiant']) : '';
    $mot_de_passe = is_string($donnees['mot_de_passe'] ?? null) ? $donnees['mot_de_passe'] : '';

    if ($identifiant === '' || $mot_de_passe === '') {
        erreur(400, 'Identifiant et mot de passe obligatoires');
    }

    /* prepare() + execute() car l'identifiant est une saisie de l'utilisateur (pas d'injection SQL) */
    $requete = connexion()->prepare(
        "SELECT c.id_compte, c.mot_de_passe_hash, b.id_benevole, b.prenom, b.nom
         FROM compte c
         JOIN benevole b ON b.id_benevole = c.id_benevole
         WHERE c.identifiant = :identifiant"
    );
    $requete->execute(['identifiant' => $identifiant]);
    $compte = $requete->fetch();

    /* le meme message si l'identifiant ou le mot de passe est faux : on ne dit pas quels identifiants existent */
    if (!$compte || !password_verify($mot_de_passe, $compte['mot_de_passe_hash'])) {
        erreur(401, 'Identifiant ou mot de passe incorrect');
    }

    /* nouvel identifiant de session a chaque connexion, ca evite qu'on reutilise une ancienne session */
    session_regenerate_id(true);
    $_SESSION['benevole'] = [
        'id_compte' => $compte['id_compte'],
        'id_benevole' => $compte['id_benevole'],
        'prenom' => $compte['prenom'],
        'nom' => $compte['nom'],
    ];

    repondre_json(['prenom' => $compte['prenom'], 'nom' => $compte['nom']]);
}

if ($methode === 'GET') {
    $benevole = exiger_connexion();
    repondre_json(['prenom' => $benevole['prenom'], 'nom' => $benevole['nom']]);
}

if ($methode === 'DELETE') {
    /* on vide la session puis on supprime le cookie du navigateur */
    $_SESSION = [];
    session_destroy();
    setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => '/']);
    repondre_json(['message' => 'Deconnexion reussie']);
}
