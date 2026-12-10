// espace-responsable.js : tableau de bord, gestion des activites, benevoles et affectations

const API = '../api';
let activitesChargees = [];
let benevolesCharges = [];
let activiteAAnnuler = null;
let activiteEnCoursModif = null;
let nomBenevoleConnecte = '';

const titrePage = document.getElementById('titre-page');
const sousTitrePage = document.getElementById('sous-titre-page');
const filCourant = document.getElementById('fil-courant');

const vueTableau = document.getElementById('vue-tableau');
const vueActivites = document.getElementById('vue-activites');
const vueFormulaire = document.getElementById('vue-formulaire-activite');
const vueBenevoles = document.getElementById('vue-benevoles');

const tbodyActivites = document.getElementById('tbody-activites');
const cartesMobile = document.getElementById('cartes-activites-mobile');
const retourActivites = document.getElementById('retour-activites');

const formActivite = document.getElementById('form-activite');
const retourFormActivite = document.getElementById('retour-form-activite');
const groupeLieu = document.getElementById('groupe-lieu');
const groupeVisio = document.getElementById('groupe-visio');
const groupeStatut = document.getElementById('groupe-statut');

const formAffectation = document.getElementById('form-affectation');
const selectAffActivite = document.getElementById('aff-activite');
const selectAffBenevole = document.getElementById('aff-benevole');
const badgeDispoActivite = document.getElementById('badge-dispo-activite');
const retourAffectation = document.getElementById('retour-affectation');

const modaleAnnulation = document.getElementById('modale-annulation');
const texteModaleAnnulation = document.getElementById('texte-modale-annulation');

function afficherMessage(zone, texte, type) {
    if (!zone) return;
    zone.textContent = texte;
    zone.className = type ? 'message-retour ' + type : 'message-retour';
}

function echapper(texte) {
    const div = document.createElement('div');
    div.textContent = texte ?? '';
    return div.innerHTML;
}

function formaterDateFr(dateSql) {
    if (!dateSql) return '';
    const date = new Date(dateSql + 'T00:00:00');
    const texte = date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    return texte.charAt(0).toUpperCase() + texte.slice(1);
}

function formaterDateCourte(dateSql) {
    if (!dateSql) return '';
    const date = new Date(dateSql + 'T00:00:00');
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

function formaterHeure(heureSql) {
    if (!heureSql) return '';
    const morceaux = String(heureSql).slice(0, 5).split(':');
    return morceaux[1] === '00' ? Number(morceaux[0]) + ' h' : Number(morceaux[0]) + ' h ' + morceaux[1];
}

function libelleStatut(statut) {
    const noms = { prevue: 'Prévue', modifiee: 'Modifiée', annulee: 'Annulée', terminee: 'Terminée' };
    return noms[statut] || 'Prévue';
}

/* pastille benevoles : Complet · X / X (vert) ou Manque Y · X / Z (rouge) */
function badgeBenevolesHtml(act) {
    const statut = act.statut || 'prevue';
    if (statut === 'annulee') return '';

    const requis = Number(act.nb_benevoles_requis) || 1;
    const affectes = Number(act.nb_benevoles_affectes) || 0;
    const manquants = requis - affectes;

    if (manquants <= 0) {
        return '<span class="badge badge-prevue">Complet · ' + affectes + ' / ' + requis + '</span>';
    }
    return '<span class="badge badge-annulee">Manque ' + manquants + ' · ' + affectes + ' / ' + requis + '</span>';
}

/* navigation entre les vues, memorisation de l'onglet et retour en haut */
function afficherVue(nomVue, conserverPosition) {
    vueTableau.hidden = (nomVue !== 'tableau');
    vueActivites.hidden = (nomVue !== 'activites');
    vueFormulaire.hidden = (nomVue !== 'formulaire');
    vueBenevoles.hidden = (nomVue !== 'benevoles');

    if (nomVue === 'tableau' || nomVue === 'activites' || nomVue === 'benevoles') {
        sessionStorage.setItem('onglet_responsable', nomVue);
    }

    document.querySelectorAll('.onglet').forEach(function (onglet) {
        const estActif = (onglet.id === 'tab-' + nomVue) || (nomVue === 'formulaire' && onglet.id === 'tab-activites');
        onglet.classList.toggle('actif', estActif);
        onglet.setAttribute('aria-selected', String(estActif));
    });

    if (nomVue === 'tableau') {
        titrePage.textContent = nomBenevoleConnecte ? 'Bonjour ' + nomBenevoleConnecte : 'Bonjour';
        sousTitrePage.textContent = 'Espace responsable – gérez les activités, les inscriptions et les bénévoles.';
        filCourant.textContent = 'Tableau de bord';
    } else if (nomVue === 'activites') {
        titrePage.textContent = nomBenevoleConnecte ? 'Bonjour ' + nomBenevoleConnecte : 'Bonjour';
        sousTitrePage.textContent = 'Espace responsable – gérez les activités, les inscriptions et les bénévoles.';
        filCourant.textContent = 'Activités';
    } else if (nomVue === 'benevoles') {
        titrePage.textContent = nomBenevoleConnecte ? 'Bonjour ' + nomBenevoleConnecte : 'Bonjour';
        sousTitrePage.textContent = 'Espace responsable – gérez les activités, les inscriptions et les bénévoles.';
        filCourant.textContent = 'Bénévoles';
    }

    if (!conserverPosition) {
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
    }
}

/* affichage immediat de l'onglet memorise avant tout appel reseau (evite le flash visuel) */
afficherVue(sessionStorage.getItem('onglet_responsable') || 'tableau', true);

document.getElementById('tab-tableau').addEventListener('click', function () { afficherVue('tableau'); });
document.getElementById('tab-activites').addEventListener('click', function () { afficherVue('activites'); });
document.getElementById('tab-benevoles').addEventListener('click', function () { afficherVue('benevoles'); });

document.getElementById('fil-espace').addEventListener('click', function (e) {
    e.preventDefault();
    afficherVue('tableau');
});

document.getElementById('lien-tdb-activites').addEventListener('click', function () { afficherVue('activites'); });
document.getElementById('lien-tdb-benevoles').addEventListener('click', function () { afficherVue('benevoles'); });
document.getElementById('btn-tdb-creer').addEventListener('click', ouvrirFormulaireCreation);
document.getElementById('btn-ouvrir-creation').addEventListener('click', ouvrirFormulaireCreation);

/* deconnexion */
document.getElementById('btn-deconnexion-page').addEventListener('click', async function () {
    sessionStorage.removeItem('onglet_responsable');
    try {
        await fetch(API + '/connexion', { method: 'DELETE' });
    } catch (e) {
        // on redirige meme si le serveur ne repond pas
    }
    window.location.href = '../index.html';
});

/* affichage lieu / visio selon le format */
function actualiserChampsFormat() {
    const radioCoche = document.querySelector('input[name="act-format"]:checked');
    const format = radioCoche ? radioCoche.value : 'visio';
    const estVisio = (format === 'visio');

    groupeLieu.hidden = estVisio;
    document.getElementById('act-lieu').required = !estVisio;
    groupeVisio.hidden = (format === 'sur_place');
}

document.querySelectorAll('input[name="act-format"]').forEach(function (radio) {
    radio.addEventListener('change', actualiserChampsFormat);
});

/* selection d'une activite pour l'affectation et les inscrits */
function selectionnerActivite(act) {
    selectAffActivite.value = act.id_activite;
    actualiserDispoSelection();

    const inscrits = Number(act.nb_inscrits) || 0;
    document.getElementById('titre-inscrits').textContent = 'Inscrits – ' + act.intitule;
    document.getElementById('resume-inscrits').textContent =
        formaterDateFr(act.date_activite) + ' · ' + inscrits + ' / ' + (act.capacite_max || 0) + ' inscrits';
    document.getElementById('liste-inscrits').innerHTML = '';

    document.querySelectorAll('.carte-activite-mobile').forEach(function (el) {
        el.classList.toggle('selectionnee', Number(el.dataset.id) === Number(act.id_activite));
    });
}

/* chargement des activites */
async function chargerActivites() {
    try {
        const reponse = await fetch(API + '/activites');
        if (!reponse.ok) {
            afficherMessage(retourActivites, 'Impossible de charger les activités.', 'erreur');
            return;
        }

        activitesChargees = await reponse.json();
        document.getElementById('stat-activites').textContent = activitesChargees.length;

        tbodyActivites.innerHTML = '';
        cartesMobile.innerHTML = '';
        selectAffActivite.innerHTML = '<option value="">Choisir une activité</option>';

        const apercuTdb = document.getElementById('tdb-apercu-activites');
        apercuTdb.innerHTML = '';

        activitesChargees.forEach(function (act, index) {
            const statut = act.statut || 'prevue';
            const dateTexte = formaterDateFr(act.date_activite);
            const horaireTexte = formaterHeure(act.heure_debut) + ' – ' + formaterHeure(act.heure_fin);
            const inscrits = Number(act.nb_inscrits) || 0;
            const capaciteTexte = inscrits + ' / ' + (act.capacite_max || 0);
            const pastilleBenevoles = badgeBenevolesHtml(act);

            const opt = document.createElement('option');
            opt.value = act.id_activite;
            opt.textContent = act.intitule + ' – ' + formaterDateCourte(act.date_activite);
            selectAffActivite.appendChild(opt);

            const tr = document.createElement('tr');
            tr.innerHTML =
                '<td><strong>' + dateTexte + '</strong><br><span class="meta-texte">' + horaireTexte + '</span></td>' +
                '<td><strong>' + echapper(act.intitule) + '</strong></td>' +
                '<td><span class="badge badge-' + statut + '">' + libelleStatut(statut) + '</span></td>' +
                '<td>' + capaciteTexte + '</td>' +
                '<td>' + pastilleBenevoles + '</td>' +
                '<td class="actions-cellule"></td>';

            ajouterBoutonsActionActivite(tr.querySelector('.actions-cellule'), act);
            tbodyActivites.appendChild(tr);

            const carte = document.createElement('article');
            carte.className = 'carte-blanche carte-activite-mobile';
            carte.dataset.id = act.id_activite;
            carte.innerHTML =
                '<p class="meta-texte">' + dateTexte + ' · ' + horaireTexte + '</p>' +
                '<h3>' + echapper(act.intitule) + '</h3>' +
                '<div class="ligne-badges">' +
                '<span class="badge badge-' + statut + '">' + libelleStatut(statut) + '</span>' +
                pastilleBenevoles +
                '</div>' +
                '<p class="meta-texte">Inscrits : ' + capaciteTexte + '</p>' +
                '<div class="actions-cellule"></div>';

            carte.addEventListener('click', function (e) {
                if (e.target.tagName !== 'BUTTON') selectionnerActivite(act);
            });

            ajouterBoutonsActionActivite(carte.querySelector('.actions-cellule'), act);
            cartesMobile.appendChild(carte);

            if (index < 3) {
                const itemTdb = document.createElement('div');
                itemTdb.className = 'carte-blanche';
                itemTdb.innerHTML =
                    '<p class="meta-texte">' + dateTexte + ' · ' + horaireTexte + '</p>' +
                    '<strong>' + echapper(act.intitule) + '</strong> ' +
                    '<span class="badge badge-' + statut + '">' + libelleStatut(statut) + '</span>';
                apercuTdb.appendChild(itemTdb);
            }
        });

        if (activitesChargees.length > 0) {
            selectionnerActivite(activitesChargees[0]);
        }
    } catch (e) {
        afficherMessage(retourActivites, 'Erreur lors du chargement des activités.', 'erreur');
    }
}

function ajouterBoutonsActionActivite(conteneur, act) {
    const statut = act.statut || 'prevue';

    if (statut === 'annulee') {
        const btnDetail = document.createElement('button');
        btnDetail.type = 'button';
        btnDetail.className = 'bouton-lien';
        btnDetail.textContent = 'Voir le détail';
        btnDetail.addEventListener('click', function () { ouvrirFormulaireEdition(act); });
        conteneur.appendChild(btnDetail);
        return;
    }

    const btnModifier = document.createElement('button');
    btnModifier.type = 'button';
    btnModifier.className = 'bouton-lien';
    btnModifier.textContent = 'Modifier';
    btnModifier.addEventListener('click', function () { ouvrirFormulaireEdition(act); });

    const btnInscrits = document.createElement('button');
    btnInscrits.type = 'button';
    btnInscrits.className = 'bouton-lien';
    btnInscrits.textContent = 'Voir les inscrits';
    btnInscrits.addEventListener('click', function () {
        selectionnerActivite(act);
        document.getElementById('carte-inscrits').scrollIntoView({ behavior: 'smooth' });
    });

    const btnAnnuler = document.createElement('button');
    btnAnnuler.type = 'button';
    btnAnnuler.className = 'bouton-lien bouton-lien-danger';
    btnAnnuler.textContent = 'Annuler';
    btnAnnuler.addEventListener('click', function () { ouvrirModaleAnnulation(act); });

    conteneur.append(btnModifier, btnInscrits, btnAnnuler);
}

/* formulaire creer / modifier une activite */
function ouvrirFormulaireCreation() {
    activiteEnCoursModif = null;
    formActivite.reset();
    document.getElementById('act-id').value = '';
    if (groupeStatut) groupeStatut.hidden = true;
    document.querySelector('input[name="act-format"][value="visio"]').checked = true;
    actualiserChampsFormat();
    afficherMessage(retourFormActivite, '', '');

    titrePage.textContent = 'Créer une activité';
    sousTitrePage.textContent = 'Les champs marqués d\'une * sont obligatoires.';
    filCourant.textContent = 'Créer une activité';
    document.getElementById('btn-submit-activite').textContent = 'Enregistrer l\'activité';
    afficherVue('formulaire');
}

function ouvrirFormulaireEdition(act) {
    activiteEnCoursModif = act;
    formActivite.reset();
    document.getElementById('act-id').value = act.id_activite;
    document.getElementById('act-intitule').value = act.intitule;
    document.getElementById('act-date').value = act.date_activite;
    document.getElementById('act-debut').value = String(act.heure_debut).slice(0, 5);
    document.getElementById('act-fin').value = String(act.heure_fin).slice(0, 5);

    const radioFormat = document.querySelector('input[name="act-format"][value="' + act.format + '"]');
    if (radioFormat) radioFormat.checked = true;

    if (act.capacite_max) document.getElementById('act-capacite').value = act.capacite_max;
    if (act.nb_benevoles_requis) document.getElementById('act-benevoles-requis').value = act.nb_benevoles_requis;
    if (act.id_type) document.getElementById('act-type').value = act.id_type;
    if (act.id_thematique) document.getElementById('act-thematique').value = act.id_thematique;
    if (act.id_referent) document.getElementById('act-referent').value = act.id_referent;
    if (act.id_lieu) document.getElementById('act-lieu').value = act.id_lieu;
    document.getElementById('act-visio').value = act.lien_visio || '';
    document.getElementById('act-materiel').value = act.materiel_necessaire || '';
    document.getElementById('act-description').value = act.description || '';

    if (groupeStatut) groupeStatut.hidden = true;
    actualiserChampsFormat();
    afficherMessage(retourFormActivite, '', '');

    titrePage.textContent = 'Modifier une activité';
    sousTitrePage.textContent = 'Les champs marqués d\'une * sont obligatoires.';
    filCourant.textContent = 'Modifier une activité';
    document.getElementById('btn-submit-activite').textContent = 'Enregistrer les modifications';
    afficherVue('formulaire');
}

document.getElementById('btn-fermer-formulaire').addEventListener('click', function () {
    afficherVue('activites');
});

formActivite.addEventListener('submit', async function (evenement) {
    evenement.preventDefault();
    afficherMessage(retourFormActivite, '', '');

    const idModif = document.getElementById('act-id').value;
    const format = document.querySelector('input[name="act-format"]:checked').value;
    const lieuValeur = document.getElementById('act-lieu').value;
    const thematiqueValeur = document.getElementById('act-thematique').value;

    const donnees = {
        intitule: document.getElementById('act-intitule').value.trim(),
        date_activite: document.getElementById('act-date').value,
        heure_debut: document.getElementById('act-debut').value,
        heure_fin: document.getElementById('act-fin').value,
        capacite_max: Number(document.getElementById('act-capacite').value),
        nb_benevoles_requis: Number(document.getElementById('act-benevoles-requis').value) || null,
        format: format,
        id_type: Number(document.getElementById('act-type').value),
        id_referent: Number(document.getElementById('act-referent').value),
        id_thematique: thematiqueValeur ? Number(thematiqueValeur) : null,
        id_lieu: format !== 'visio' && lieuValeur ? Number(lieuValeur) : null,
        lien_visio: format !== 'sur_place' ? (document.getElementById('act-visio').value.trim() || null) : null,
        materiel_necessaire: document.getElementById('act-materiel').value.trim() || null,
        description: document.getElementById('act-description').value.trim() || null
    };

    if (idModif && activiteEnCoursModif) {
        const horaireOuLieuChange =
            donnees.date_activite !== activiteEnCoursModif.date_activite ||
            donnees.heure_debut !== String(activiteEnCoursModif.heure_debut).slice(0, 5) ||
            donnees.heure_fin !== String(activiteEnCoursModif.heure_fin).slice(0, 5) ||
            String(donnees.id_lieu || '') !== String(activiteEnCoursModif.id_lieu || '');

        donnees.statut = horaireOuLieuChange ? 'modifiee' : (activiteEnCoursModif.statut || 'modifiee');
    }

    const adresse = idModif ? API + '/activites/' + idModif : API + '/activites';
    const methode = idModif ? 'PUT' : 'POST';

    try {
        const reponse = await fetch(adresse, {
            method: methode,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(donnees)
        });
        const resultat = await reponse.json();

        if (!reponse.ok) {
            afficherMessage(retourFormActivite, resultat.erreur || 'Erreur lors de l\'enregistrement.', 'erreur');
            return;
        }

        afficherMessage(retourActivites, resultat.message, 'succes');
        await chargerActivites();
        afficherVue('activites');
    } catch (e) {
        afficherMessage(retourFormActivite, 'Impossible de joindre le serveur.', 'erreur');
    }
});

/* modale de confirmation d'annulation */
function ouvrirModaleAnnulation(act) {
    activiteAAnnuler = act;
    const inscrits = Number(act.nb_inscrits) || 0;
    texteModaleAnnulation.textContent =
        '« ' + act.intitule + ' », ' + formaterDateFr(act.date_activite) +
        '. Les ' + inscrits + ' inscrits et les bénévoles affectés seront prévenus par email, et l\'activité passera au statut « Annulée ».';
    modaleAnnulation.showModal();
}

document.getElementById('btn-annuler-modale').addEventListener('click', function () {
    modaleAnnulation.close();
    activiteAAnnuler = null;
});

document.getElementById('btn-confirmer-annulation').addEventListener('click', async function () {
    if (!activiteAAnnuler) return;

    try {
        const reponse = await fetch(API + '/activites/' + activiteAAnnuler.id_activite, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ statut: 'annulee' })
        });
        const resultat = await reponse.json();
        modaleAnnulation.close();

        if (!reponse.ok) {
            afficherMessage(retourActivites, resultat.erreur || 'Erreur lors de l\'annulation.', 'erreur');
            return;
        }

        afficherMessage(retourActivites, 'L\'activité « ' + activiteAAnnuler.intitule + ' » a été annulée.', 'succes');
        await chargerActivites();
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
    } catch (e) {
        modaleAnnulation.close();
        afficherMessage(retourActivites, 'Impossible de joindre le serveur.', 'erreur');
    }
});

/* chargement et affichage des benevoles */
async function chargerBenevoles() {
    try {
        const reponse = await fetch(API + '/benevoles');
        if (!reponse.ok) return;

        benevolesCharges = await reponse.json();
        document.getElementById('stat-benevoles').textContent = benevolesCharges.length;

        const nbResponsables = benevolesCharges.filter(function (b) { return b.est_responsable; }).length;
        document.getElementById('compteur-benevoles').textContent =
            benevolesCharges.length + ' bénévoles actifs' + (nbResponsables ? ', dont ' + nbResponsables + ' responsables' : '');

        const selectReferent = document.getElementById('act-referent');
        selectReferent.innerHTML = '';
        selectAffBenevole.innerHTML = '<option value="">Choisir un bénévole</option>';

        const listeTdbBenevoles = document.getElementById('tdb-apercu-benevoles');
        listeTdbBenevoles.innerHTML = '';
        let totalDispos = 0;

        benevolesCharges.forEach(function (b) {
            const nom = b.prenom + ' ' + b.nom;
            selectReferent.add(new Option(nom, b.id_benevole));
            selectAffBenevole.add(new Option(nom, b.id_benevole));

            const dispos = (b.disponibilites || []).filter(function (d) {
                return d.reponse === true || d.reponse === 't';
            });
            totalDispos += dispos.length;

            if (dispos.length > 0 && listeTdbBenevoles.children.length < 4) {
                const li = document.createElement('li');
                li.innerHTML =
                    '<span><strong>' + echapper(nom) + '</strong></span>' +
                    '<span class="badge badge-prevue">' + dispos.length + ' dispo(s)</span>';
                listeTdbBenevoles.appendChild(li);
            }
        });

        document.getElementById('stat-dispos').textContent = totalDispos;
        afficherTableauBenevoles();
        actualiserDispoSelection();
    } catch (e) {
        document.getElementById('compteur-benevoles').textContent = 'Impossible de charger les bénévoles.';
    }
}

function libelleRoleAffectation(role) {
    return role === 'accueil' ? 'Accueil' : 'Animation';
}

function afficherTableauBenevoles() {
    const recherche = document.getElementById('filtre-recherche').value.trim().toLowerCase();
    const filtreRole = document.getElementById('filtre-role').value;
    const tbody = document.getElementById('tbody-benevoles');
    const mobile = document.getElementById('cartes-benevoles-mobile');
    tbody.innerHTML = '';
    mobile.innerHTML = '';

    benevolesCharges.forEach(function (b) {
        const nomComplet = b.prenom + ' ' + b.nom;
        const estResponsable = Boolean(b.est_responsable);
        const estReferent = activitesChargees.some(function (a) { return Number(a.id_referent) === Number(b.id_benevole); });

        if (recherche && !nomComplet.toLowerCase().includes(recherche)) return;
        if (filtreRole === 'responsable' && !estResponsable) return;
        if (filtreRole === 'referent' && !estReferent) return;
        if (filtreRole === 'benevole' && estResponsable) return;

        let badgesRoles = estResponsable
            ? '<span class="badge badge-responsable">Responsable</span>'
            : '<span class="badge badge-prevue">Bénévole</span>';
        if (estReferent) {
            badgesRoles += ' <span class="badge badge-modifiee">Référent</span>';
        }

        const affectations = b.affectations || [];
        const texteAffectations = affectations.length > 0
            ? affectations.map(function (af) {
                return echapper(af.intitule) + ' (' + formaterDateCourte(af.date_activite) + ') – ' + libelleRoleAffectation(af.role);
            }).join('<br>')
            : '<span class="meta-texte">Aucune affectation à venir</span>';

        const contactTexte = echapper(b.email || b.telephone || '—');

        const tr = document.createElement('tr');
        tr.innerHTML =
            '<td><strong>' + echapper(nomComplet) + '</strong></td>' +
            '<td>' + contactTexte + '</td>' +
            '<td><div class="ligne-badges">' + badgesRoles + '</div></td>' +
            '<td>' + texteAffectations + '</td>' +
            '<td class="actions-colonne"><button type="button" class="bouton-lien btn-affecter-direct">Affecter</button></td>';

        tr.querySelector('.btn-affecter-direct').addEventListener('click', function () {
            selectAffBenevole.value = b.id_benevole;
            actualiserDispoSelection();
            afficherVue('activites', true);
            formAffectation.scrollIntoView({ behavior: 'smooth' });
        });
        tbody.appendChild(tr);

        const carte = document.createElement('article');
        carte.className = 'carte-blanche carte-activite-mobile';
        carte.innerHTML =
            '<h3>' + echapper(nomComplet) + '</h3>' +
            '<div class="ligne-badges">' + badgesRoles + '</div>' +
            '<p class="meta-texte">' + contactTexte + '</p>' +
            '<p class="meta-texte">' + texteAffectations + '</p>' +
            '<div class="actions-cellule"><button type="button" class="bouton-lien btn-affecter-direct">Affecter</button></div>';

        carte.querySelector('.btn-affecter-direct').addEventListener('click', function () {
            selectAffBenevole.value = b.id_benevole;
            actualiserDispoSelection();
            afficherVue('activites', true);
            formAffectation.scrollIntoView({ behavior: 'smooth' });
        });
        mobile.appendChild(carte);
    });
}

document.getElementById('filtre-recherche').addEventListener('input', afficherTableauBenevoles);
document.getElementById('filtre-role').addEventListener('change', afficherTableauBenevoles);

/* indicateur de disponibilite lors de l'affectation */
function actualiserDispoSelection() {
    const idAct = Number(selectAffActivite.value);
    const idBen = Number(selectAffBenevole.value);

    if (!idAct || !idBen) {
        badgeDispoActivite.textContent = '—';
        badgeDispoActivite.className = 'badge badge-neutre';
        return;
    }

    const benevole = benevolesCharges.find(function (b) { return Number(b.id_benevole) === idBen; });
    const dispo = benevole && (benevole.disponibilites || []).find(function (d) { return Number(d.id_activite) === idAct; });

    if (dispo && (dispo.reponse === true || dispo.reponse === 't')) {
        badgeDispoActivite.textContent = 'Oui';
        badgeDispoActivite.className = 'badge badge-prevue';
    } else if (dispo) {
        badgeDispoActivite.textContent = 'Non';
        badgeDispoActivite.className = 'badge badge-annulee';
    } else {
        badgeDispoActivite.textContent = 'Non renseignée';
        badgeDispoActivite.className = 'badge badge-neutre';
    }
}

selectAffActivite.addEventListener('change', actualiserDispoSelection);
selectAffBenevole.addEventListener('change', actualiserDispoSelection);

/* envoi de l'affectation */
formAffectation.addEventListener('submit', async function (evenement) {
    evenement.preventDefault();
    afficherMessage(retourAffectation, '', '');

    const roleCoche = document.querySelector('input[name="aff-role"]:checked');
    const donnees = {
        id_activite: Number(selectAffActivite.value),
        id_benevole: Number(selectAffBenevole.value),
        role: roleCoche ? roleCoche.value : 'animation',
        tache: document.getElementById('aff-tache').value.trim() || null
    };

    try {
        const reponse = await fetch(API + '/affectations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(donnees)
        });
        const resultat = await reponse.json();

        if (!reponse.ok) {
            afficherMessage(retourAffectation, resultat.erreur || 'Erreur lors de l\'affectation.', 'erreur');
            return;
        }

        afficherMessage(retourAffectation, resultat.message, 'succes');
        document.getElementById('aff-tache').value = '';
        await chargerActivites();
        await chargerBenevoles();
    } catch (e) {
        afficherMessage(retourAffectation, 'Impossible de joindre le serveur.', 'erreur');
    }
});

/* verification de la session et restauration de l'onglet actif */
async function verifierConnexion() {
    try {
        const reponse = await fetch(API + '/connexion');
        if (!reponse.ok) {
            window.location.href = 'connexion.html';
            return;
        }
        const benevole = await reponse.json();
        nomBenevoleConnecte = benevole.prenom || '';

        const ongletMemorise = sessionStorage.getItem('onglet_responsable') || 'tableau';
        afficherVue(ongletMemorise, true);

        await chargerActivites();
        await chargerBenevoles();
    } catch (e) {
        window.location.href = 'connexion.html';
    }
}

verifierConnexion();