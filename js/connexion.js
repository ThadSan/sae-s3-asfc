// connexion.js : envoie le formulaire de connexion a l'API, affiche l'erreur ou redirige vers l'espace responsable
// PS: pas de mot de passe garde en JS, c'est le serveur qui garde la session (cookie)

const PAGE_ESPACE = 'espace-responsable.html';   // page ouverte apres une connexion reussie

const formulaire = document.getElementById('form-connexion');
const champIdentifiant = document.getElementById('identifiant');
const champMotDePasse = document.getElementById('mot_de_passe');
const zoneErreur = document.getElementById('erreur-connexion');
const boutonEnvoyer = formulaire.querySelector('button[type="submit"]');
const boutonAfficher = formulaire.querySelector('.bouton-afficher');
const texteAfficher = boutonAfficher.querySelector('.bouton-afficher-texte');

/* bouton "Afficher" / "Masquer" du mot de passe */
boutonAfficher.addEventListener('click', function () {
  const estCache = champMotDePasse.type === 'password';
  champMotDePasse.type = estCache ? 'text' : 'password';
  texteAfficher.textContent = estCache ? 'Masquer' : 'Afficher';
  champMotDePasse.focus();
});

/* messages d'erreur */
// affiche le message en haut du formulaire, met les champs en rouge et le focus sur le bon champ
function afficherErreur(message, champ) {
  zoneErreur.textContent = message;
  champIdentifiant.setAttribute('aria-invalid', 'true');
  champMotDePasse.setAttribute('aria-invalid', 'true');
  champ.focus();
}

function effacerErreur() {
  zoneErreur.textContent = '';
  champIdentifiant.removeAttribute('aria-invalid');
  champMotDePasse.removeAttribute('aria-invalid');
}

/* envoi du formulaire */
formulaire.addEventListener('submit', async function (evenement) {
  evenement.preventDefault();
  effacerErreur();

  const identifiant = champIdentifiant.value.trim();
  const motDePasse = champMotDePasse.value;

  // on verifie d'abord cote navigateur pour eviter un appel inutile
  if (identifiant === '' || motDePasse === '') {
    afficherErreur('Renseignez votre identifiant et votre mot de passe.', identifiant === '' ? champIdentifiant : champMotDePasse);
    return;
  }

  boutonEnvoyer.disabled = true;   // evite d'envoyer deux fois si on clique plusieurs fois

  try {
    const reponse = await fetch('../api/connexion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifiant: identifiant, mot_de_passe: motDePasse })
    });

    if (reponse.ok) {
      window.location.href = PAGE_ESPACE;
      return;
    }

    if (reponse.status === 401) {
      champMotDePasse.value = '';
      afficherErreur('Identifiant ou mot de passe incorrect. Vérifiez votre saisie, puis réessayez.', champMotDePasse);
    } else if (reponse.status === 400) {
      afficherErreur('Renseignez votre identifiant et votre mot de passe.', champIdentifiant);
    } else {
      afficherErreur('Une erreur est survenue. Réessayez dans quelques instants.', champIdentifiant);
    }
  } catch (e) {
    // le serveur ne repond pas (docker eteint, pas de reseau...)
    afficherErreur('Impossible de joindre le serveur. Réessayez dans quelques instants.', champIdentifiant);
  } finally {
    boutonEnvoyer.disabled = false;
  }
});
