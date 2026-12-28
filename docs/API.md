# API de l'ASFC

- Adresse en local : `http://localhost:8080/api` (après `docker compose up -d --build`)
- Les données sont envoyées et renvoyées en JSON
- En cas d'erreur, l'API renvoie `{"erreur": "message"}` avec le code HTTP correspondant

## Connexion des bénévoles

Gère la connexion à l'espace bénévoles. La connexion est gardée côté serveur dans une session PHP (cookie `PHPSESSID`, `HttpOnly` et `SameSite=Lax`).

Compte de test : `s.bernard` / `demo2027`

| Méthode | Route | Rôle |
|---|---|---|
| `POST` | `/api/connexion` | se connecter |
| `GET` | `/api/connexion` | savoir quel bénévole est connecté |
| `DELETE` | `/api/connexion` | se déconnecter |

### POST /api/connexion

Corps de la requête :

```json
{ "identifiant": "s.bernard", "mot_de_passe": "demo2027" }
```

| Code | Cas | Réponse |
|---|---|---|
| 200 | identifiant et mot de passe corrects | `{"prenom": "Sophie", "nom": "Bernard"}` |
| 400 | JSON invalide ou champ manquant / vide | `{"erreur": "Identifiant et mot de passe obligatoires"}` |
| 401 | identifiant inconnu ou mot de passe faux | `{"erreur": "Identifiant ou mot de passe incorrect"}` |

- Le mot de passe est vérifié avec `password_verify()` sur la colonne `mot_de_passe_hash` de la table `compte`.
- La requête utilise `prepare()` + `execute()`, car l'identifiant est saisi par l'utilisateur.
- Le même message est renvoyé pour un identifiant inconnu et pour un mauvais mot de passe : on ne révèle pas quels identifiants existent.
- L'identifiant de session est renouvelé à chaque connexion (`session_regenerate_id()`).

### GET /api/connexion

| Code | Cas | Réponse |
|---|---|---|
| 200 | un bénévole est connecté | `{"prenom": "Sophie", "nom": "Bernard"}` |
| 401 | personne n'est connecté | `{"erreur": "Connexion requise"}` |

### DELETE /api/connexion

Vide la session et supprime le cookie. Répond toujours `200` : `{"message": "Deconnexion reussie"}`.

### Protéger une API : `exiger_connexion()`

Fonction de `api/outils.php`, à appeler en haut d'un fichier d'API réservé aux bénévoles. Si personne n'est connecté, elle répond `401` et arrête le script. Sinon, elle renvoie le bénévole connecté :

```php
$benevole = exiger_connexion();
// $benevole['id_compte'], $benevole['id_benevole'], $benevole['prenom'], $benevole['nom']
```

### Tests

`tests/connexion.http` (extension VS Code « REST Client ») : à lancer dans l'ordre, de 1 à 8.

### Page

`pages/connexion.html` (+ `js/connexion.js`, `css/connexion.css`) : formulaire de connexion. En cas d'échec, un message d'erreur s'affiche. En cas de réussite, la page redirige vers l'espace responsable. Le lien « Espace bénévoles » est dans la navbar de toutes les pages.

## Activités

Liste et détail des activités de l'association. Ces routes sont publiques (aucune connexion requise). Le lien de visioconférence n'est volontairement pas renvoyé : il est envoyé par mail après l'inscription.

| Méthode | Route | Rôle |
|---|---|---|
| `GET` | `/api/activites` | liste des prochaines activités (filtres possibles) |
| `GET` | `/api/activites/{id}` | détail d'une activité |
| `GET` | `/api/thematiques` | liste des thématiques (pour les filtres) |

### GET /api/activites

Renvoie les activités à venir (date >= aujourd'hui) qui ne sont pas annulées, triées par date puis par heure.

Paramètres facultatifs (un filtre vide est ignoré) :

| Paramètre | Valeur | Exemple |
|---|---|---|
| `type` | identifiant du type d'activité | `?type=1` |
| `thematique` | identifiant de la thématique | `?thematique=5` |

| Code | Cas | Réponse |
|---|---|---|
| 200 | succès (liste éventuellement vide) | tableau d'activités |
| 400 | `type` ou `thematique` n'est pas un nombre | `{"erreur": "Le filtre type doit être un nombre"}` |

Exemple de réponse :

```json
[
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
    "type": "Atelier pacing",
    "thematique": "Pacing et gestion de l'énergie",
    "nom_salle": null,
    "adresse_lieu": null,
    "places_restantes": 0
  }
]
```

### GET /api/activites/{id}

Renvoie la même structure qu'un élément de la liste, pour une seule activité (objet et non tableau).

| Code | Cas | Réponse |
|---|---|---|
| 200 | l'activité existe | objet activité |
| 404 | identifiant inconnu ou qui n'est pas un nombre | `{"erreur": "Activité introuvable"}` |

- `places_restantes` n'est pas stocké : il est calculé par `capacite_max` moins le nombre d'inscriptions au statut `inscrit` (les inscrits en liste d'attente, annulés ou désistés ne comptent pas).
- `nom_salle`, `adresse_lieu` et `thematique` valent `null` quand l'activité n'a pas de lieu (visio) ou pas de thématique (jointures `LEFT JOIN`).
- Les filtres sont passés à la base avec `prepare()` + `execute()`, car ils sont saisis par l'utilisateur.

### GET /api/thematiques

| Code | Cas | Réponse |
|---|---|---|
| 200 | succès | `[{"id_thematique": 1, "libelle": "Pacing et gestion de l'énergie"}, ...]` |

### Tests

`tests/activites.http` (extension « REST Client ») : 11 requêtes couvrant la liste, les filtres, le détail, les erreurs 400 et 404 et les thématiques.

### Page

`index.html` (+ `js/agenda.js`) : la section « Prochaines activités » affiche les 3 prochaines activités avec `fetch('/api/activites')`. Pendant le chargement, un message annonce l'attente. Si l'API ne répond pas, un message d'erreur s'affiche (`role="alert"`).