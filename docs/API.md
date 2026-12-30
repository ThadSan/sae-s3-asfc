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
```markdown
## Gestion des activités, bénévoles et affectations

Permet à un bénévole responsable connecté de créer, modifier ou annuler des activités, de consulter les bénévoles et leurs disponibilités, et de les affecter aux activités. Toutes ces routes appellent `exiger_connexion()` (renvoient `401` si non connecté).

| Méthode | Route | Rôle |
|---|---|---|
| `POST` | `/api/activites` | créer une activité |
| `PUT` | `/api/activites/{id}` | modifier ou annuler une activité |
| `GET` | `/api/benevoles` | lister les bénévoles avec leurs disponibilités |
| `POST` | `/api/affectations` | affecter un bénévole à une activité |

### POST /api/activites

Champs obligatoires : `intitule`, `date_activite`, `heure_debut`, `heure_fin`, `capacite_max`, `format` (`sur_place`, `visio` ou `hybride`), `id_type`, `id_referent`. Si `format` vaut `sur_place` ou `hybride`, `id_lieu` est obligatoire (et interdit si `format` vaut `visio`).

Corps de la requête :

```json
{
  "intitule": "Atelier gestion de la fatigue",
  "date_activite": "2027-03-10",
  "heure_debut": "14:00:00",
  "heure_fin": "16:00:00",
  "capacite_max": 15,
  "format": "visio",
  "lien_visio": "[https://meet.jit.si/asfc-atelier-fatigue](https://meet.jit.si/asfc-atelier-fatigue)",
  "id_type": 1,
  "id_referent": 1
}

```

| Code | Cas | Réponse |
| --- | --- | --- |
| 201 | activité créée (statut initial `'prevue'`) | `{"message": "Activité créée avec succès", "id_activite": 12}` |
| 400 | champ manquant ou données invalides (visio avec un lieu, capacité ≤ 0…) | `{"erreur": "La capacité maximale doit être supérieure à 0."}` |
| 401 | personne n'est connecté | `{"erreur": "Connexion requise"}` |

### PUT /api/activites/{id}

On n'envoie que les champs à modifier : les autres conservent leur valeur actuelle.

* Le statut : s'il n'est pas envoyé, l'activité passe en `'modifiee'`, sauf si elle est déjà `'annulee'`.
* Si elle passe à `'annulee'` : une ligne est ajoutée dans `historique_modif`, et des notifications par mail sont créées dans `notification` pour les inscrits et les bénévoles affectés.

Corps de la requête (exemple d'annulation) :

```json
{
  "statut": "annulee",
  "motif": "Intervenant indisponible"
}

```

| Code | Cas | Réponse |
| --- | --- | --- |
| 200 | activité mise à jour | `{"message": "Activité mise à jour avec succès"}` |
| 400 | id invalide, statut invalide ou données invalides | `{"erreur": "Statut invalide ('prevue', 'modifiee', 'annulee' ou 'terminee')."}` |
| 401 | personne n'est connecté | `{"erreur": "Connexion requise"}` |
| 404 | activité introuvable | `{"erreur": "Activité introuvable."}` |

### GET /api/benevoles

Renvoie la liste des bénévoles avec : `nom`, `prenom`, contact (`email`, `telephone`, `adresse`), `est_responsable`, `disponibilites[]` et `affectations[]` (à venir).

> **RGPD :** Cette route renvoie des données personnelles (nom, prénom, email, téléphone, adresse) et est strictement réservée aux bénévoles connectés.

| Code | Cas | Réponse |
| --- | --- | --- |
| 200 | un bénévole est connecté | `[{"id_benevole": 5, "nom": "Bernard", "prenom": "Sophie", "email": "sophie.bernard@exemple.fr", "telephone": "06 00 00 00 05", "est_responsable": true, "disponibilites": [], "affectations": []}]` |
| 401 | personne n'est connecté | `{"erreur": "Connexion requise"}` |

### POST /api/affectations

Affecte un bénévole à une activité.

Corps de la requête (`tache` est facultatif) :

```json
{
  "id_benevole": 4,
  "id_activite": 1,
  "role": "accueil",
  "tache": "Accueillir les participants en visio"
}

```

| Code | Cas | Réponse |
| --- | --- | --- |
| 201 | affectation enregistrée | `{"message": "Bénévole affecté avec succès"}` |
| 400 | champ manquant, rôle invalide (`accueil` ou `animation`), bénévole ou activité introuvable | `{"erreur": "Rôle invalide ('accueil' ou 'animation')."}` |
| 401 | personne n'est connecté | `{"erreur": "Connexion requise"}` |
| 409 | bénévole déjà affecté à cette activité | `{"erreur": "Ce bénévole est déjà affecté à cette activité."}` |

### Tests

`tests/gestion.http` (extension VS Code « REST Client ») : permet de tester la création, la modification, l'annulation d'activités, la liste des bénévoles et l'affectation.

### Page

`pages/espace-responsable.html` (+ `js/espace-responsable.js`, `css/espace-responsable.css`) : tableau de bord de l'espace responsable permettant de gérer les activités, consulter les bénévoles et effectuer des affectations.

```

```