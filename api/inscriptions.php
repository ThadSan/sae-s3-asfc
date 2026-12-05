<?php

/* inscriptions aux activites
   POST /api/inscriptions : s'inscrire (inscrit ou liste d'attente)
   PUT  /api/inscriptions : annuler (et faire monter la liste d'attente)
   pas de require ici : le routeur (index.php) a deja charge db.php et outils.php */

/* ---------- petites fonctions utiles ---------- */

/* lit un champ texte du json, renvoie '' s'il manque ou si ce n'est pas du texte */
function champ_texte($json, $cle)
{
    $valeur = $json[$cle] ?? '';
    return is_string($valeur) ? trim($valeur) : '';
}

/* id_activite doit etre un entier > 0 sinon 400 */
function lire_id_activite($json)
{
    $id = filter_var($json['id_activite'] ?? null, FILTER_VALIDATE_INT);
    if ($id === false || $id <= 0) {
        erreur(400, 'id_activite manquant ou invalide');
    }
    return $id;
}

/* verifie email / telephone s'ils sont remplis (400 sinon) et renvoie null quand c'est vide */
function lire_contact($json)
{
    $email = champ_texte($json, 'email');
    $telephone = champ_texte($json, 'telephone');

    if ($email !== '' && (strlen($email) > 100 || !filter_var($email, FILTER_VALIDATE_EMAIL))) {
        erreur(400, 'email invalide');
    }
    /* 15 caracteres max car la colonne est en VARCHAR(15) */
    if ($telephone !== '' && !preg_match('/^[0-9 +().-]{6,15}$/', $telephone)) {
        erreur(400, 'téléphone invalide');
    }

    return [$email === '' ? null : $email, $telephone === '' ? null : $telephone];
}

/* cherche un participant par email puis par telephone, renvoie son id ou null */
function trouver_participant($pdo, $email, $telephone)
{
    if ($email !== null) {
        $st = $pdo->prepare('SELECT id_participant FROM participant WHERE lower(email) = lower(?)');
        $st->execute([$email]);
        $id = $st->fetchColumn();
        if ($id !== false) {
            return (int)$id;
        }
    }
    if ($telephone !== null) {
        $st = $pdo->prepare('SELECT id_participant FROM participant WHERE telephone = ?');
        $st->execute([$telephone]);
        $id = $st->fetchColumn();
        if ($id !== false) {
            return (int)$id;
        }
    }
    return null;
}

/* annule la transaction en cours puis repond avec une erreur */
function erreur_annulee($pdo, $code, $message)
{
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    erreur($code, $message);
}

/* verrouille la ligne de l'activite : deux inscriptions en meme temps ne peuvent pas depasser la capacite */
function verrouiller_activite($pdo, $id_activite)
{
    $st = $pdo->prepare('SELECT capacite_max, statut FROM activite WHERE id_activite = ? FOR UPDATE');
    $st->execute([$id_activite]);
    return $st->fetch();
}

function compter_inscrits($pdo, $id_activite)
{
    $st = $pdo->prepare("SELECT COUNT(*) FROM inscription
                         WHERE id_activite = ? AND statut_inscription = 'inscrit'");
    $st->execute([$id_activite]);
    return (int)$st->fetchColumn();
}

/* ---------- POST : s'inscrire ---------- */

function creer_inscription($pdo)
{
    $json = lire_json();

    $nom = champ_texte($json, 'nom');
    $prenom = champ_texte($json, 'prenom');
    [$email, $telephone] = lire_contact($json);
    $id_activite = lire_id_activite($json);

    if ($nom === '' || $prenom === '') {
        erreur(400, 'nom et prénom obligatoires');
    }
    if (strlen($nom) > 50 || strlen($prenom) > 50) {
        erreur(400, 'nom ou prénom trop long (50 caractères maximum)');
    }
    /* la table participant demande au moins un email ou un telephone */
    if ($email === null && $telephone === null) {
        erreur(400, 'email ou téléphone obligatoire');
    }

    try {
        $pdo->beginTransaction();

        $activite = ($id_activite <= 2147483647) ? verrouiller_activite($pdo, $id_activite) : false;
        if (!$activite) {
            erreur_annulee($pdo, 404, 'Activité introuvable');
        }
        if ($activite['statut'] === 'annulee' || $activite['statut'] === 'terminee') {
            erreur_annulee($pdo, 409, 'Cette activité est ' . ($activite['statut'] === 'annulee' ? 'annulée' : 'terminée'));
        }

        /* on cree le participant seulement s'il n'existe pas encore */
        $id_participant = trouver_participant($pdo, $email, $telephone);
        if ($id_participant === null) {
            $st = $pdo->prepare('INSERT INTO participant (nom, prenom, email, telephone)
                                 VALUES (?, ?, ?, ?) RETURNING id_participant');
            $st->execute([$nom, $prenom, $email, $telephone]);
            $id_participant = (int)$st->fetchColumn();
        }

        /* deja inscrit ou en liste d'attente => 409 */
        $st = $pdo->prepare('SELECT statut_inscription FROM inscription
                             WHERE id_participant = ? AND id_activite = ?');
        $st->execute([$id_participant, $id_activite]);
        $ancien = $st->fetchColumn();
        if ($ancien === 'inscrit' || $ancien === 'liste_attente') {
            erreur_annulee($pdo, 409, 'Cette personne est déjà inscrite à cette activité');
        }

        /* reste-t-il de la place ? */
        if (compter_inscrits($pdo, $id_activite) < $activite['capacite_max']) {
            $statut = 'inscrit';
            $rang = null;
        } else {
            $statut = 'liste_attente';
            $st = $pdo->prepare("SELECT COALESCE(MAX(rang_attente), 0) + 1 FROM inscription
                                 WHERE id_activite = ? AND statut_inscription = 'liste_attente'");
            $st->execute([$id_activite]);
            $rang = (int)$st->fetchColumn();
        }

        if ($ancien === false) {
            $st = $pdo->prepare('INSERT INTO inscription (id_participant, id_activite, statut_inscription, rang_attente)
                                 VALUES (?, ?, ?, ?)');
            $st->execute([$id_participant, $id_activite, $statut, $rang]);
        } else {
            /* la personne s'etait annulee avant : la cle (participant, activite) existe deja, on reactive la ligne */
            $st = $pdo->prepare('UPDATE inscription
                                 SET statut_inscription = ?, rang_attente = ?, date_inscription = CURRENT_DATE,
                                     date_annulation = NULL, present = NULL
                                 WHERE id_participant = ? AND id_activite = ?');
            $st->execute([$statut, $rang, $id_participant, $id_activite]);
        }

        $pdo->commit();
    } catch (PDOException $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        erreur(500, 'Erreur serveur');
    }

    if ($statut === 'inscrit') {
        $message = 'Inscription confirmée';
    } else {
        $message = 'Activité complète : vous êtes en liste d\'attente (rang ' . $rang . ')';
    }

    repondre_json([
        'id_participant' => $id_participant,
        'id_activite' => $id_activite,
        'statut_inscription' => $statut,
        'rang_attente' => $rang,
        'message' => $message,
    ], 201);
}

/* ---------- PUT : annuler ---------- */

function annuler_inscription($pdo)
{
    $json = lire_json();

    $id_activite = lire_id_activite($json);
    [$email, $telephone] = lire_contact($json);

    /* on retrouve la personne par son id_participant, sinon par son email / telephone */
    $id_participant = null;
    if (isset($json['id_participant'])) {
        $id_participant = filter_var($json['id_participant'], FILTER_VALIDATE_INT);
        if ($id_participant === false || $id_participant <= 0) {
            erreur(400, 'id_participant invalide');
        }
    } elseif ($email === null && $telephone === null) {
        erreur(400, 'id_participant, email ou téléphone obligatoire');
    }

    $promu = null;

    try {
        $pdo->beginTransaction();

        $activite = ($id_activite <= 2147483647) ? verrouiller_activite($pdo, $id_activite) : false;
        if (!$activite) {
            erreur_annulee($pdo, 404, 'Activité introuvable');
        }

        if ($id_participant === null) {
            $id_participant = trouver_participant($pdo, $email, $telephone);
        }

        $inscription = false;
        if ($id_participant !== null && $id_participant <= 2147483647) {
            $st = $pdo->prepare('SELECT statut_inscription, rang_attente FROM inscription
                                 WHERE id_participant = ? AND id_activite = ? FOR UPDATE');
            $st->execute([$id_participant, $id_activite]);
            $inscription = $st->fetch();
        }
        if (!$inscription) {
            erreur_annulee($pdo, 404, 'Inscription introuvable');
        }
        if ($inscription['statut_inscription'] === 'annule' || $inscription['statut_inscription'] === 'desiste') {
            erreur_annulee($pdo, 409, 'Cette inscription est déjà annulée');
        }

        $st = $pdo->prepare("UPDATE inscription
                             SET statut_inscription = 'annule', date_annulation = CURRENT_DATE, rang_attente = NULL
                             WHERE id_participant = ? AND id_activite = ?");
        $st->execute([$id_participant, $id_activite]);

        if ($inscription['statut_inscription'] === 'inscrit') {
            /* une place se libere : la premiere personne de la liste d'attente passe inscrite */
            if (compter_inscrits($pdo, $id_activite) < $activite['capacite_max']) {
                $st = $pdo->prepare("SELECT id_participant, rang_attente FROM inscription
                                     WHERE id_activite = ? AND statut_inscription = 'liste_attente'
                                     ORDER BY rang_attente LIMIT 1");
                $st->execute([$id_activite]);
                $premier = $st->fetch();

                if ($premier) {
                    $st = $pdo->prepare("UPDATE inscription SET statut_inscription = 'inscrit', rang_attente = NULL
                                         WHERE id_participant = ? AND id_activite = ?");
                    $st->execute([$premier['id_participant'], $id_activite]);
                    $promu = (int)$premier['id_participant'];
                    $rang_libere = $premier['rang_attente'];
                }
            }
        } else {
            /* la personne etait en liste d'attente : elle libere son rang */
            $rang_libere = $inscription['rang_attente'];
        }

        /* ceux qui etaient derriere gagnent une place dans la liste d'attente */
        if (isset($rang_libere)) {
            $st = $pdo->prepare("UPDATE inscription SET rang_attente = rang_attente - 1
                                 WHERE id_activite = ? AND statut_inscription = 'liste_attente' AND rang_attente > ?");
            $st->execute([$id_activite, $rang_libere]);
        }

        $pdo->commit();
    } catch (PDOException $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        erreur(500, 'Erreur serveur');
    }

    repondre_json([
        'id_participant' => $id_participant,
        'id_activite' => $id_activite,
        'statut_inscription' => 'annule',
        'promu' => $promu,
        'message' => $promu === null ? 'Inscription annulée'
                                     : 'Inscription annulée, la première personne de la liste d\'attente est inscrite',
    ]);
}

/* ---------- ce que le routeur appelle ---------- */

$pdo = connexion();

if ($methode === 'POST') {
    creer_inscription($pdo);
} elseif ($methode === 'PUT') {
    annuler_inscription($pdo);
}
