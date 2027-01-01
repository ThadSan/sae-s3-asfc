<?php
// Liste des thématiques => remplir les filtres
//  sans prepare() requis car la requête ne contient aucune saisie de l'utilisateur

$resultat = connexion()->query("SELECT id_thematique, libelle FROM thematique ORDER BY libelle");
repondre_json($resultat->fetchAll());