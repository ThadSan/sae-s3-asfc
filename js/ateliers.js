// page "nos ateliers" : liste des activites + formulaire d'inscription
// on parle a l'api avec fetch (GET /api/activites et POST /api/inscriptions)

const liste = document.getElementById("liste-ateliers");
const etatListe = document.getElementById("etat-liste");
const boutonReessayer = document.getElementById("bouton-reessayer");
const selectActivite = document.getElementById("activite");

const formulaire = document.getElementById("form-inscription");
const boutonEnvoyer = document.getElementById("bouton-envoyer");
const retourOk = document.getElementById("retour-ok");
const retourErreur = document.getElementById("retour-erreur");

// ce qu'on affiche a la place du format de la base
const FORMATS = { sur_place: "Sur place", visio: "En visio", hybride: "Hybride" };

// message quand l'api ne repond pas (reseau coupe, serveur eteint, reponse bizarre...)
const MESSAGE_API_HS = "Le service d'inscription ne répond pas pour le moment. Merci de réessayer dans quelques minutes.";


/* ---------- la liste des ateliers ---------- */

// "2027-01-14" -> "jeudi 14 janvier 2027"
function formaterDate(texte) {
  const [annee, mois, jour] = texte.split("-").map(Number);
  const date = new Date(annee, mois - 1, jour);
  return date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

// "14:00:00" -> "14 h 00" (espaces insecables pour que l'heure ne se coupe pas en fin de ligne)
function formaterHeure(texte) {
  return texte.slice(0, 2) + "\u00a0h\u00a0" + texte.slice(3, 5);
}

// on construit avec textContent (pas innerHTML) : si un titre contient du html il ne sera pas execute
function creerCarte(activite) {
  const carte = document.createElement("li");
  carte.className = "carte atelier";

  const titre = document.createElement("h3");
  titre.textContent = activite.intitule;

  const infos = document.createElement("p");
  infos.className = "atelier-infos";
  infos.textContent = formaterDate(activite.date_activite) + ", de " +
    formaterHeure(activite.heure_debut) + " à " + formaterHeure(activite.heure_fin);

  const format = document.createElement("span");
  format.className = "atelier-format";
  format.textContent = FORMATS[activite.format] || activite.format;

  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.className = "btn btn-secondaire";
  bouton.textContent = "S'inscrire";
  // le nom complet pour les lecteurs d'ecran (sinon on entend 5 fois "S'inscrire")
  bouton.setAttribute("aria-label", "S'inscrire à : " + activite.intitule);
  bouton.addEventListener("click", function () {
    selectActivite.value = String(activite.id_activite);
    effacerErreur(selectActivite);
    formulaire.scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("prenom").focus({ preventScroll: true });
  });

  carte.append(titre, infos, format, bouton);
  return carte;
}

function afficherAteliers(activites) {
  liste.replaceChildren();
  // on garde l'atelier choisi si on recharge la liste
  const choisi = selectActivite.value;
  selectActivite.replaceChildren(new Option("Choisissez un atelier", ""));

  for (const activite of activites) {
    liste.append(creerCarte(activite));
    selectActivite.append(new Option(
      activite.intitule + " (" + formaterDate(activite.date_activite) + ")",
      String(activite.id_activite)
    ));
  }
  selectActivite.value = choisi;
}

async function chargerAteliers() {
  etatListe.textContent = "Chargement des ateliers…";
  etatListe.classList.remove("est-erreur");
  boutonReessayer.hidden = true;

  try {
    const reponse = await fetch("/api/activites");
    if (!reponse.ok) {
      throw new Error("statut " + reponse.status);
    }
    const activites = await reponse.json();
    if (!Array.isArray(activites)) {
      throw new Error("reponse inattendue");
    }

    afficherAteliers(activites);
    etatListe.textContent = activites.length === 0
      ? "Aucun atelier n'est prévu pour le moment."
      : activites.length + (activites.length === 1 ? " activité à venir" : " activités à venir");
    // s'il n'y a rien a choisir on ne laisse pas envoyer le formulaire
    boutonEnvoyer.disabled = activites.length === 0;
  } catch (e) {
    liste.replaceChildren();
    etatListe.textContent = "Impossible de charger la liste des ateliers. Vérifiez votre connexion puis réessayez.";
    etatListe.classList.add("est-erreur");
    boutonReessayer.hidden = false;
  }
}

boutonReessayer.addEventListener("click", chargerAteliers);


/* ---------- verification du formulaire (cote navigateur) ---------- */

function messageErreur(champ) {
  return document.getElementById("erreur-" + champ.id);
}

function afficherErreur(champ, texte) {
  messageErreur(champ).textContent = texte;
  champ.setAttribute("aria-invalid", "true");
}

function effacerErreur(champ) {
  messageErreur(champ).textContent = "";
  champ.removeAttribute("aria-invalid");
}

// renvoie la liste des champs en erreur (le premier sert a placer le focus)
function verifierFormulaire() {
  const erreurs = [];
  const f = formulaire.elements;
  const email = f.email.value.trim();
  const telephone = f.telephone.value.trim();

  for (const champ of [f.id_activite, f.prenom, f.nom, f.email, f.telephone, f.consentement]) {
    effacerErreur(champ);
  }

  if (f.id_activite.value === "") {
    afficherErreur(f.id_activite, "Choisissez un atelier.");
    erreurs.push(f.id_activite);
  }
  if (f.prenom.value.trim() === "") {
    afficherErreur(f.prenom, "Indiquez votre prénom.");
    erreurs.push(f.prenom);
  }
  if (f.nom.value.trim() === "") {
    afficherErreur(f.nom, "Indiquez votre nom.");
    erreurs.push(f.nom);
  }

  if (email === "" && telephone === "") {
    afficherErreur(f.email, "Indiquez une adresse email ou un numéro de téléphone.");
    erreurs.push(f.email);
  } else {
    // meme idee que l'api : un @ et un point apres
    if (email !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      afficherErreur(f.email, "Cette adresse email n'est pas valide (exemple : nom@mail.fr).");
      erreurs.push(f.email);
    }
    if (telephone !== "" && !/^[0-9 +().-]{6,15}$/.test(telephone)) {
      afficherErreur(f.telephone, "Ce numéro n'est pas valide (6 à 15 chiffres, par exemple 06 12 34 56 78).");
      erreurs.push(f.telephone);
    }
  }

  if (!f.consentement.checked) {
    afficherErreur(f.consentement, "Vous devez accepter pour vous inscrire.");
    erreurs.push(f.consentement);
  }
  return erreurs;
}

// on enleve l'erreur d'un champ des qu'on le modifie
formulaire.addEventListener("input", function (evenement) {
  if (evenement.target.id && messageErreur(evenement.target)) {
    effacerErreur(evenement.target);
  }
});


/* ---------- envoi de l'inscription ---------- */

function effacerRetours() {
  retourOk.textContent = "";
  retourErreur.textContent = "";
}

formulaire.addEventListener("submit", async function (evenement) {
  evenement.preventDefault();
  effacerRetours();

  const erreurs = verifierFormulaire();
  if (erreurs.length > 0) {
    erreurs[0].focus();
    return;
  }

  const f = formulaire.elements;
  const donnees = {
    id_activite: Number(f.id_activite.value),
    nom: f.nom.value.trim(),
    prenom: f.prenom.value.trim()
  };
  // on n'envoie que ce qui est rempli
  if (f.email.value.trim() !== "") donnees.email = f.email.value.trim();
  if (f.telephone.value.trim() !== "") donnees.telephone = f.telephone.value.trim();

  boutonEnvoyer.disabled = true;
  boutonEnvoyer.textContent = "Envoi en cours…";

  try {
    const reponse = await fetch("/api/inscriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(donnees)
    });

    // si le serveur renvoie autre chose que du json (page d'erreur php, 502...) on tombe dans le catch
    const resultat = await reponse.json();

    if (reponse.status === 201) {
      retourOk.textContent = resultat.message;
      formulaire.reset();
    } else {
      // 400 / 404 / 409 : l'api donne deja une phrase lisible dans "erreur"
      retourErreur.textContent = resultat.erreur || MESSAGE_API_HS;
      if (reponse.status === 404) {
        // l'atelier n'existe plus : on remet la liste a jour
        chargerAteliers();
      }
    }
  } catch (e) {
    retourErreur.textContent = MESSAGE_API_HS;
  } finally {
    boutonEnvoyer.disabled = false;
    boutonEnvoyer.textContent = "Je m'inscris";
  }
});

chargerAteliers();
