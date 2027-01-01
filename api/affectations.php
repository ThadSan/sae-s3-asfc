<?php
exiger_connexion();
$pdo = connexion();

$data = lire_json();

// 1. Vérifier les champs obligatoires
$obligatoires = ['id_benevole', 'id_activite', 'role'];
foreach ($obligatoires as $champ) {
    if (empty($data[$champ])) {
        erreur(400, "Le champ '$champ' est obligatoire.");
    }
}

// 2. Vérifier le rôle autorisé par la contrainte valeur_role
if (!in_array($data['role'], ['accueil', 'animation'])) {
    erreur(400, "Le rôle doit être 'accueil' ou 'animation'.");
}

// 3. Vérifier si le bénévole est déjà affecté à cette activité (409)
$stmtDoublon = $pdo->prepare(
    "SELECT 1 FROM affectation
     WHERE id_benevole = ? AND id_activite = ?"
);
$stmtDoublon->execute([$data['id_benevole'], $data['id_activite']]);

if ($stmtDoublon->fetch()) {
    erreur(409, "Ce bénévole est déjà affecté à cette activité.");
}

// 4. Insérer l'affectation (avec la colonne optionnelle tache si fournie)
try {
    $stmt = $pdo->prepare(
        "INSERT INTO affectation (id_benevole, id_activite, role, tache)
         VALUES (?, ?, ?, ?)"
    );
    $stmt->execute([
        $data['id_benevole'],
        $data['id_activite'],
        $data['role'],
        $data['tache'] ?? null
    ]);

    repondre_json([
        'message' => 'Bénévole affecté avec succès',
        'id_benevole' => (int)$data['id_benevole'],
        'id_activite' => (int)$data['id_activite'],
        'role' => $data['role']
    ], 201);

} catch (PDOException $e) {
    if ($e->getCode() === '23505') {
        erreur(409, "Ce bénévole est déjà affecté à cette activité.");
    }
    erreur(400, "Impossible d'affecter ce bénévole (bénévole ou activité introuvable).");
}