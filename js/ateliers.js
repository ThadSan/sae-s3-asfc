// page "nos ateliers" : liste des activites avec filtres + formulaire d'inscription
// on parle a l'api avec fetch (GET /api/activites et POST /api/inscriptions)

const liste = document.getElementById("liste-ateliers");
const etatListe = document.getElementById("etat-liste");
const erreurListe = document.getElementById("erreur-liste");
const boutonReessayer = document.getElementById("bouton-reessayer");
const boutonVoirPlus = document.getElementById("voir-plus");

const filtres = document.getElementById("filtres");
const filtreType = document.getElementById("filtre-type");
const filtreThematique = document.getElementById("filtre-thematique");

const formulaire = document.getElementById("form-inscription");
const selectActivite = document.getElementById("activite");
const boutonEnvoyer = document.getElementById("bouton-envoyer");
const retour = document.getElementById("retour");
const retourTexte = document.getElementById("retour-texte");

// les permanences telephoniques sont deja sur la page contact, on ne les montre pas ici
const TYPES_EXCLUS = ["Permanence téléphonique"];

// format de la base -> texte + couleur du badge (peche = sur place, menthe = visio, bleu = hybride)
const FORMATS = {
  sur_place: { texte: "Sur place", couleur: "peche" },
  visio: { texte: "Visio", couleur: "menthe" },
  hybride: { texte: "Hybride", couleur: "bleu" }
};

// nombre de cartes affichees sur mobile avant "voir les autres activites"
const NB_CARTES_MOBILE = 3;

// toutes les activites recues de l'api (on filtre dans le navigateur)
let activites = [];


/* ---------- petites fonctions d'affichage ---------- */

// "2027-01-14" -> "Jeudi 14 janvier 2027"
function formaterDate(texte) {
  const [annee, mois, jour] = texte.split("-").map(Number);
  const date = new Date(annee, mois - 1, jour);
  const resultat = date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return resultat.charAt(0).toUpperCase() + resultat.slice(1);
}

// "14:00:00" -> "14 h", "18:30:00" -> "18 h 30" (espaces insecables pour ne pas couper l'heure)
function formaterHeure(texte) {
  const heures = Number(texte.slice(0, 2));
  const minutes = texte.slice(3, 5);
  return heures + " h" + (minutes === "00" ? "" : " " + minutes);
}

// "3 bis rue Guigonis, 06300 Nice" -> "Nice"
function ville(adresse) {
  const trouve = /\d{5}\s+(.+)$/.exec(adresse || "");
  return trouve ? trouve[1] : "";
}

function creerBadge(texte, couleur) {
  const badge = document.createElement("span");
  badge.className = "badge badge-" + couleur;
  badge.textContent = texte;
  return badge;
}

function creerParagraphe(classe, texte) {
  const p = document.createElement("p");
  p.className = classe;
  p.textContent = texte;
  return p;
}

// petite icone camera (decorative, cachee aux lecteurs d'ecran)
function iconeVisio() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  const chemin = document.createElementNS(ns, "path");
  chemin.setAttribute("d", "M15 10l5-3v10l-5-3M3 7h12v10H3z");
  svg.append(chemin);
  return svg;
}

function estComplete(activite) {
  return activite.places_restantes <= 0;
}


/* ---------- une carte = une activite ---------- */

// on construit avec textContent (pas innerHTML) : un titre qui contient du html ne sera pas execute
function creerCarte(activite) {
  const carte = document.createElement("li");
  carte.className = "atelier";

  // ligne de badges : "type · thematique" + format
  const badges = document.createElement("div");
  badges.className = "badges";
  const categorie = activite.thematique
    ? activite.type_activite + " · " + activite.thematique
    : activite.type_activite;
  badges.append(creerBadge(categorie, "gris"));
  const format = FORMATS[activite.format];
  if (format) {
    badges.append(creerBadge(format.texte, format.couleur));
  }

  const titre = document.createElement("h3");
  titre.textContent = activite.intitule;

  const date = creerParagraphe("atelier-date",
    formaterDate(activite.date_activite) + " · " +
    formaterHeure(activite.heure_debut) + " – " + formaterHeure(activite.heure_fin));

  carte.append(badges, titre, date);

  // lieu (sur place et hybride)
  if (activite.lieu) {
    const nomLieu = activite.lieu.split(" - ")[0];
    const laVille = ville(activite.adresse_lieu);
    carte.append(creerParagraphe("atelier-lieu", "Lieu : " + nomLieu + (laVille ? ", " + laVille : "")));
  }

  // encadre visio
  if (activite.format === "visio" || activite.format === "hybride") {
    const info = document.createElement("p");
    info.className = "info-visio";
    const texte = document.createElement("span");
    texte.textContent = activite.format === "hybride"
      ? "Pour suivre en visio : le lien de connexion sera envoyé par email après l'inscription."
      : "Le lien de connexion sera envoyé par email après l'inscription.";
    info.append(iconeVisio(), texte);
    carte.append(info);
  }

  // places restantes ou complet
  const complete = estComplete(activite);
  const places = document.createElement("div");
  places.className = "badges";
  if (complete) {
    places.append(creerBadge("Complet · liste d'attente", "orange"));
  } else {
    const n = activite.places_restantes;
    places.append(creerBadge(n + (n > 1 ? " places restantes" : " place restante"), "vert"));
  }
  carte.append(places);

  if (activite.description) {
    carte.append(creerParagraphe("atelier-description", activite.description));
  }

  // bouton : s'inscrire, ou rejoindre la liste d'attente si c'est complet
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.className = complete ? "btn btn-secondaire" : "btn btn-primaire";
  bouton.textContent = complete ? "Rejoindre la liste d'attente" : "S'inscrire";
  // le nom complet pour les lecteurs d'ecran (sinon on entend plusieurs fois "S'inscrire")
  bouton.setAttribute("aria-label", bouton.textContent + " : " + activite.intitule);
  bouton.addEventListener("click", function () {
    selectActivite.value = String(activite.id_activite);
    effacerErreur(selectActivite);
    formulaire.scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("nom").focus({ preventScroll: true });
  });
  carte.append(bouton);

  return carte;
}


/* ---------- filtres ---------- */

// remplit une liste deroulante avec les valeurs differentes, sans doublon, triees
function remplirFiltre(select, valeurs, texteTous) {
  const choisi = select.value;
  select.replaceChildren(new Option(texteTous, ""));
  [...new Set(valeurs.filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"))
    .forEach((valeur) => select.append(new Option(valeur, valeur)));
  select.value = choisi;
}

function activitesFiltrees() {
  return activites.filter((a) =>
    (filtreType.value === "" || a.type_activite === filtreType.value) &&
    (filtreThematique.value === "" || a.thematique === filtreThematique.value));
}

function afficherListe() {
  const visibles = activitesFiltrees();
  liste.replaceChildren(...visibles.map(creerCarte));

  if (activites.length === 0) {
    etatListe.textContent = "Aucun atelier n'est prévu pour le moment.";
  } else if (visibles.length === 0) {
    etatListe.textContent = "Aucune activité ne correspond à ces filtres.";
  } else {
    etatListe.textContent = visibles.length + (visibles.length === 1 ? " activité à venir" : " activités à venir");
  }

  // mobile : on replie la liste a 3 cartes
  const enTrop = visibles.length - NB_CARTES_MOBILE;
  liste.classList.toggle("est-repliee", enTrop > 0);
  boutonVoirPlus.hidden = enTrop <= 0;
  boutonVoirPlus.textContent = enTrop === 1 ? "Voir l'autre activité →" : "Voir les " + enTrop + " autres activités →";
}

filtreType.addEventListener("change", afficherListe);
filtreThematique.addEventListener("change", afficherListe);
filtres.addEventListener("reset", function () {
  // le reset remet les selects a zero juste apres l'evenement
  setTimeout(afficherListe, 0);
});
filtres.addEventListener("submit", (e) => e.preventDefault());

boutonVoirPlus.addEventListener("click", function () {
  liste.classList.remove("est-repliee");
  boutonVoirPlus.hidden = true;
  // on place le focus sur la 4e carte pour les personnes au clavier
  const quatrieme = liste.children[NB_CARTES_MOBILE];
  if (quatrieme) {
    quatrieme.setAttribute("tabindex", "-1");
    quatrieme.focus();
  }
});


/* ---------- chargement depuis l'api ---------- */

function remplirSelectActivite() {
  const choisi = selectActivite.value;
  selectActivite.replaceChildren(new Option("Choisir un atelier", ""));
  for (const a of activites) {
    selectActivite.append(new Option(a.intitule + " – " + formaterDate(a.date_activite), String(a.id_activite)));
  }
  selectActivite.value = choisi;
}

async function chargerAteliers() {
  etatListe.textContent = "Chargement des ateliers…";
  erreurListe.hidden = true;

  try {
    const reponse = await fetch("/api/activites");
    if (!reponse.ok) {
      throw new Error("statut " + reponse.status);
    }
    const donnees = await reponse.json();
    if (!Array.isArray(donnees)) {
      throw new Error("reponse inattendue");
    }

    activites = donnees.filter((a) => !TYPES_EXCLUS.includes(a.type_activite));
    remplirFiltre(filtreType, activites.map((a) => a.type_activite), "Tous les types");
    remplirFiltre(filtreThematique, activites.map((a) => a.thematique), "Toutes les thématiques");
    remplirSelectActivite();
    afficherListe();
    boutonEnvoyer.disabled = activites.length === 0;
  } catch (e) {
    liste.replaceChildren();
    boutonVoirPlus.hidden = true;
    etatListe.textContent = "";
    erreurListe.hidden = false;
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

  for (const champ of [f.id_activite, f.nom, f.prenom, f.email, f.telephone, f.consentement]) {
    effacerErreur(champ);
  }

  if (f.id_activite.value === "") {
    afficherErreur(f.id_activite, "Ce champ est obligatoire.");
    erreurs.push(f.id_activite);
  }
  if (f.nom.value.trim() === "") {
    afficherErreur(f.nom, "Ce champ est obligatoire.");
    erreurs.push(f.nom);
  }
  if (f.prenom.value.trim() === "") {
    afficherErreur(f.prenom, "Ce champ est obligatoire.");
    erreurs.push(f.prenom);
  }

  if (email === "" && telephone === "") {
    afficherErreur(f.email, "Indiquez au moins une adresse email ou un numéro de téléphone.");
    erreurs.push(f.email);
  } else {
    // meme idee que l'api : un @ et un point apres
    if (email !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      afficherErreur(f.email, "Saisissez une adresse email valide (ex. : nom@exemple.fr).");
      erreurs.push(f.email);
    }
    if (telephone !== "" && !/^[0-9 +().-]{6,15}$/.test(telephone)) {
      afficherErreur(f.telephone, "Saisissez un numéro valide (ex. : 06 12 34 56 78).");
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


/* ---------- messages apres l'envoi ---------- */

// type : "succes" (vert), "info" (bleu, liste d'attente) ou "erreur" (rouge)
function afficherRetour(type, texte) {
  retour.className = "alerte alerte-" + type;
  // erreur : role alert (annonce tout de suite) ; sinon status
  retour.setAttribute("role", type === "erreur" ? "alert" : "status");
  retourTexte.textContent = texte;
  retour.hidden = false;
}

function cacherRetour() {
  retour.hidden = true;
  retourTexte.textContent = "";
}

const MESSAGE_API_HS = "Impossible d'envoyer votre inscription pour le moment. Réessayez plus tard ou appelez l'accueil téléphonique.";

// texte du message vert, comme sur la maquette
function messageInscrit(idActivite) {
  const a = activites.find((x) => x.id_activite === idActivite);
  if (!a) {
    return "Votre inscription est confirmée. Un rappel vous sera envoyé.";
  }
  const date = formaterDate(a.date_activite);
  return "Vous êtes inscrit à « " + a.intitule + " », le " + date.charAt(0).toLowerCase() + date.slice(1) +
    " à " + formaterHeure(a.heure_debut) + ". Un rappel vous sera envoyé.";
}


/* ---------- envoi de l'inscription ---------- */

formulaire.addEventListener("submit", async function (evenement) {
  evenement.preventDefault();
  cacherRetour();

  const erreurs = verifierFormulaire();
  if (erreurs.length > 0) {
    erreurs[0].focus();
    return;
  }

  const f = formulaire.elements;
  const idActivite = Number(f.id_activite.value);
  const donnees = { id_activite: idActivite, nom: f.nom.value.trim(), prenom: f.prenom.value.trim() };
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

    // si le serveur renvoie autre chose que du json (page d'erreur, 502...) on tombe dans le catch
    const resultat = await reponse.json();

    if (reponse.status === 201) {
      if (resultat.statut_inscription === "liste_attente") {
        afficherRetour("info", "Vous êtes sur la liste d'attente (rang " + resultat.rang_attente +
          "). Nous vous préviendrons si une place se libère.");
      } else {
        afficherRetour("succes", messageInscrit(idActivite));
      }
      formulaire.reset();
      // les places restantes ont change : on recharge la liste
      chargerAteliers();
    } else {
      // 400 / 404 / 409 : l'api donne deja une phrase lisible dans "erreur"
      afficherRetour("erreur", resultat.erreur || MESSAGE_API_HS);
      if (reponse.status === 404) {
        chargerAteliers();
      }
    }
  } catch (e) {
    afficherRetour("erreur", MESSAGE_API_HS);
  } finally {
    boutonEnvoyer.disabled = activites.length === 0;
    boutonEnvoyer.textContent = "Valider mon inscription";
  }
  retour.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

chargerAteliers();
