# Documentation de l'API

Toutes les routes passent par `api/index.php` (`/api/<ressource>`).
Les réponses sont en JSON (UTF-8). En cas d'erreur, le corps est toujours `{ "erreur": "message" }`.

## Activités

### GET /api/activites : les activités à venir

Renvoie les activités dont la date n'est pas passée, sauf celles qui sont annulées ou terminées, triées par date.
Utilisée par la page `pages/ateliers.html` (qui retire les permanences téléphoniques, déjà sur la page contact).

Exemple d'élément renvoyé :

```json
{
  "id_activite": 1,
  "intitule": "Atelier pacing : gérer son énergie au quotidien",
  "date_activite": "2027-01-14",
  "heure_debut": "14:00:00",
  "heure_fin": "15:30:00",
  "format": "visio",
  "statut": "prevue",
  "description": "Atelier en petit groupe pour apprendre à doser ses efforts.",
  "capacite_max": 3,
  "type_activite": "Atelier pacing",
  "thematique": "Pacing et gestion de l'énergie",
  "lieu": null,
  "adresse_lieu": null,
  "places_restantes": 0
}
```

`places_restantes` = `capacite_max` moins le nombre d'inscriptions au statut `inscrit` (jamais négatif). `0` veut dire complet : une nouvelle inscription part en liste d'attente.

## Inscriptions

Ressource : `/api/inscriptions` (fichier `api/inscriptions.php`).
Tables utilisées : `participant`, `inscription` et `activite` (pour la capacité).

### POST /api/inscriptions : s'inscrire à une activité

Corps de la requête (JSON) :

| Champ | Type | Obligatoire | Remarque |
|---|---|---|---|
| `id_activite` | entier | oui | numéro de l'activité |
| `nom` | texte | oui | 50 caractères maximum |
| `prenom` | texte | oui | 50 caractères maximum |
| `email` | texte | oui, si pas de `telephone` | adresse valide, 100 caractères maximum |
| `telephone` | texte | oui, si pas de `email` | chiffres, espaces, `+ ( ) . -`, de 6 à 15 caractères |

Fonctionnement :

- le participant est retrouvé par son email (sans tenir compte des majuscules) puis par son téléphone ; s'il n'existe pas encore il est créé dans la table `participant` ;
- s'il reste de la place (nombre de `inscrit` < `capacite_max`) : `statut_inscription` = `inscrit` ;
- si l'activité est complète : `statut_inscription` = `liste_attente`, avec un `rang_attente` (1 = premier de la liste) ;
- une personne qui s'était annulée peut se réinscrire (sa ligne d'inscription est réactivée) ;
- tout se fait dans une transaction, et la ligne de l'activité est verrouillée : deux inscriptions en même temps ne peuvent pas dépasser la capacité.

Exemple de réponse `201 Created` :

```json
{
  "id_participant": 13,
  "id_activite": 1,
  "statut_inscription": "liste_attente",
  "rang_attente": 3,
  "message": "Activité complète : vous êtes en liste d'attente (rang 3)"
}
```

Quand il reste de la place : `"statut_inscription": "inscrit"` et `"rang_attente": null`.

| Code | Cas |
|---|---|
| 201 | inscription créée (inscrit ou liste d'attente) |
| 400 | JSON invalide, `id_activite` / `nom` / `prenom` manquant, ni `email` ni `telephone`, email ou téléphone invalide, nom ou prénom trop long |
| 404 | l'activité n'existe pas |
| 409 | la personne est déjà inscrite (ou en liste d'attente) à cette activité ; l'activité est annulée ou terminée |

### PUT /api/inscriptions : annuler une inscription

Corps de la requête (JSON) :

| Champ | Type | Obligatoire | Remarque |
|---|---|---|---|
| `id_activite` | entier | oui | numéro de l'activité |
| `id_participant` | entier | oui, si pas d'`email` ni de `telephone` | numéro renvoyé par le POST |
| `email` ou `telephone` | texte | alternative à `id_participant` | la personne est retrouvée avec |

Fonctionnement :

- l'inscription passe à `statut_inscription` = `annule`, avec `date_annulation` = date du jour ;
- **bonus** : si la personne annulée était `inscrit`, la première personne de la liste d'attente (rang le plus petit) passe `inscrit` et les autres avancent d'un rang ;
- si la personne annulée était en liste d'attente, celles qui étaient derrière avancent d'un rang.

Exemple de réponse `200 OK` :

```json
{
  "id_participant": 1,
  "id_activite": 1,
  "statut_inscription": "annule",
  "promu": 4,
  "message": "Inscription annulée, la première personne de la liste d'attente est inscrite"
}
```

`promu` contient l'`id_participant` de la personne qui vient de passer inscrite, ou `null` s'il n'y a eu personne à faire monter.

| Code | Cas |
|---|---|
| 200 | inscription annulée |
| 400 | JSON invalide, `id_activite` manquant ou invalide, aucun moyen de retrouver la personne (`id_participant`, `email`, `telephone`) |
| 404 | l'activité ou l'inscription n'existe pas |
| 409 | l'inscription est déjà annulée |

### Remarques

- les requêtes SQL utilisent `prepare()` + `execute()` partout, car les valeurs viennent de l'utilisateur ;
- il n'y a pas d'authentification pour l'instant : n'importe qui connaissant l'email d'un participant peut annuler son inscription ;
- les tests à rejouer à la main sont dans `tests/inscriptions.http` ;
- la page qui utilise cette API est `pages/ateliers.html` (avec `js/ateliers.js`).
