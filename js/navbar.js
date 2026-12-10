const boutonBurger = document.querySelector(".bouton-burger");
const menu = document.getElementById("menu-principal");
const boutonDeroulant = document.querySelector(".menu-deroulant-bouton");
const sousMenu = document.getElementById("sous-menu-maladie");

// même valeur que le @media (min-width: 1280px) du css de l'en-tête
const ecranOrdinateur = window.matchMedia("(min-width: 1280px)");

/* menu burger */
function ouvrirMenu() {
  menu.classList.add("est-ouvert");
  boutonBurger.setAttribute("aria-expanded", "true");
  // on met le focus sur le premier lien pour ceux qui naviguent au clavier
  menu.querySelector("a, button").focus();
}

function fermerMenu(rendreFocus) {
  menu.classList.remove("est-ouvert");
  boutonBurger.setAttribute("aria-expanded", "false");
  if (rendreFocus) {
    boutonBurger.focus();
  }
}

if (boutonBurger && menu) {
  boutonBurger.addEventListener("click", function () {
    const estOuvert = boutonBurger.getAttribute("aria-expanded") === "true";
    if (estOuvert) {
      fermerMenu(false);
    } else {
      ouvrirMenu();
    }
  });

  // si on agrandit la fenêtre en mode ordinateur, on remet le menu à zéro
  ecranOrdinateur.addEventListener("change", function () {
    fermerMenu(false);
    fermerSousMenu();
  });
}

/* sous-menu "Comprendre la maladie" */
function fermerSousMenu() {
  if (!sousMenu) return;
  sousMenu.classList.remove("est-ouvert");
  boutonDeroulant.setAttribute("aria-expanded", "false");
}

if (boutonDeroulant && sousMenu) {
  boutonDeroulant.addEventListener("click", function () {
    const estOuvert = boutonDeroulant.getAttribute("aria-expanded") === "true";
    sousMenu.classList.toggle("est-ouvert", !estOuvert);
    boutonDeroulant.setAttribute("aria-expanded", String(!estOuvert));
  });

  // si on clique en dehors du sous-menu (sur ordinateur) ça le ferme
  document.addEventListener("click", function (evenement) {
    if (ecranOrdinateur.matches && !boutonDeroulant.parentElement.contains(evenement.target)) {
      fermerSousMenu();
    }
  });
}

/* touche Échap : ferme d'abord le sous-menu, puis le menu */
document.addEventListener("keydown", function (evenement) {
  if (evenement.key !== "Escape") return;

  if (sousMenu && sousMenu.classList.contains("est-ouvert")) {
    fermerSousMenu();
    boutonDeroulant.focus();
  } else if (menu && menu.classList.contains("est-ouvert")) {
    fermerMenu(true);
  }
});

/* benevole connecte : "Bonjour Prenom" + "Se deconnecter" a la place de "Espace benevoles" */

// on trouve la racine du site grace au lien du logo ("index.html" ou "../index.html")
const lienLogo = document.querySelector('.logo');
const racine = lienLogo ? lienLogo.getAttribute('href').replace('index.html', '') : '';
const adresseConnexion = racine + 'api/connexion';

async function afficherBenevoleConnecte() {
  let reponse;
  try {
    reponse = await fetch(adresseConnexion);
  } catch (e) {
    return;   // pas de serveur PHP (ex : GitHub Pages) : on laisse la navbar telle quelle
  }
  if (!reponse.ok) {
    return;   // 401 : personne n'est connecte
  }

  const benevole = await reponse.json();

  // le lien est dans la barre du haut (ordinateur) et dans le menu mobile
  const liens = document.querySelectorAll('.entete-haut a[href$="connexion.html"], .menu-secondaire a[href$="connexion.html"]');
  liens.forEach(function (lien) {
    const bonjour = document.createElement('li');
    bonjour.className = 'bonjour';
    bonjour.textContent = 'Bonjour ' + benevole.prenom;   // textContent : le prenom n'est jamais lu comme du HTML

    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'bouton-deconnexion';
    bouton.textContent = 'Se déconnecter';
    bouton.addEventListener('click', seDeconnecter);

    const elementBouton = document.createElement('li');
    elementBouton.appendChild(bouton);

    lien.parentElement.replaceWith(bonjour, elementBouton);
  });
}

async function seDeconnecter() {
  try {
    await fetch(adresseConnexion, { method: 'DELETE' });
  } catch (e) {
    // le serveur ne repond pas : on revient quand meme a l'accueil
  }
  window.location.href = racine + 'index.html';   // retour a l'accueil une fois deconnecte
}

afficherBenevoleConnecte();
