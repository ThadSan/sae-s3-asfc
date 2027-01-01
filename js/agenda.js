// agenda.js : affiche les 3 prochaines activités sur l'accueil (data de l'API)

const chargement = document.querySelector('#agenda-chargement');
const messageErreur = document.querySelector('#agenda-erreur');
const liste = document.querySelector('#liste-agenda');

const FORMATS = { sur_place: 'Sur place', visio: 'En visio', hybride: 'Hybride' };

chargerAgenda();

async function chargerAgenda() {
    try {
        const reponse = await fetch('/api/activites');
        if (!reponse.ok) {
            throw new Error('Réponse ' + reponse.status);
        }
        const activites = (await reponse.json()).filter(a => a.statut !== 'annulee');

        if (activites.length === 0) {
            chargement.textContent = 'Aucune activité prévue pour le moment.';
            return;
        }

        chargement.hidden = true;
        activites.slice(0, 3).forEach(afficherActivite);
    } catch (erreur) {
        // risques: API en panne, réseau coupé ou réponse invalide
        chargement.hidden = true;
        messageErreur.textContent = "Impossible de charger l'agenda pour le moment. " +
            "Réessayez plus tard ou consultez la page « Nos ateliers ».";
    }
}

// crée un élément texte (textContent, pas innerHTML : on veut pas de risque d'injection)
function creer(balise, texte, classe) {
    const element = document.createElement(balise);
    element.textContent = texte;
    if (classe) element.className = classe;
    return element;
}

function afficherActivite(activite) {
    const li = document.createElement('li');

    // date lisible + balise <time> avec la date au format machine
    const date = new Date(activite.date_activite + 'T00:00:00');
    const dateLisible = date.toLocaleDateString('fr-FR',
        { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const pDate = creer('p', '', 'date');
    const time = creer('time', dateLisible);
    time.setAttribute('datetime', activite.date_activite);
    pDate.append(time);

    // "14:00:00" -> "14h00"
    const debut = activite.heure_debut.slice(0, 5).replace(':', 'h');
    const fin = activite.heure_fin.slice(0, 5).replace(':', 'h');

    // lieu : null si c'est une activité en visio
    const lieu = activite.nom_salle ? activite.nom_salle : 'En ligne';

    let places;
    if (activite.places_restantes <= 0) {
        places = "Complet : liste d'attente";
    } else if (activite.places_restantes === 1) {
        places = '1 place restante';
    } else {
        places = activite.places_restantes + ' places restantes';
    }

    li.append(
        pDate,
        creer('h3', activite.intitule),
        creer('p', debut + ' - ' + fin + ' · ' + FORMATS[activite.format]),
        creer('p', lieu),
        creer('p', places)
    );
    liste.append(li);
}