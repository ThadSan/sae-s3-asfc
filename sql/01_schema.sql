DROP TABLE if exists benevole cascade;
DROP TABLE if exists  competence cascade;
DROP TABLE if exists type_activite cascade;
DROP TABLE if exists thematique cascade;
DROP TABLE if exists lieu cascade;
DROP TABLE if exists participant cascade;
DROP TABLE if exists formation cascade;
DROP TABLE if exists role cascade;
DROP TABLE if exists ressource cascade;
DROP TABLE if exists don cascade;

DROP TABLE IF EXISTS session cascade ;
DROP TABLE IF EXISTS compte cascade;
DROP TABLE IF EXISTS adhesion cascade;
DROP TABLE IF EXISTS activite cascade ;

DROP TABLE IF EXISTS historique_modif cascade ;
DROP TABLE IF EXISTS notification cascade ;
DROP TABLE IF EXISTS journal cascade ;

DROP TABLE IF EXISTS inscription cascade ;
DROP TABLE IF EXISTS disponibilite cascade ;
DROP TABLE IF EXISTS affectation cascade ;
DROP TABLE IF EXISTS participation cascade ;
DROP TABLE IF EXISTS autorisation cascade ;
DROP TABLE IF EXISTS a_pour_role cascade ;
DROP TABLE IF EXISTS possede cascade ;
DROP TABLE IF EXISTS exige cascade ;
DROP TABLE IF EXISTS exige_formation CASCADE;

create table  benevole(
                          id_benevole INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                          nom VARCHAR(50) NOT NULL,
                          prenom VARCHAR(50) NOT NULL,
                          email VARCHAR(100) unique NOT NULL,
                          date_arrivee DATE  NOT NULL,
                          adresse VARCHAR(255),
                          telephone VARCHAR(15),
                          centres_interet VARCHAR(255)
);

create table competence(
                           id_competence INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY ,
                           intitule VARCHAR(100) UNIQUE NOT NULL
);

create table type_activite(
                              id_type INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY ,
                              libelle VARCHAR(50) UNIQUE not null
);

create table thematique(
                           id_thematique INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY ,
                           libelle VARCHAR(50) UNIQUE NOT NULL
);

create table lieu(
                     id_lieu  INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                     nom_salle VARCHAR(100) not null,
                     adresse  VARCHAR(255) NOT NULL,
                     capacite INT          NOT NULL
);

create table participant
(
    id_participant INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nom            VARCHAR(50) NOT NULL,
    prenom         VARCHAR(50) NOT NULL,
    email          VARCHAR(100),
    telephone      VARCHAR(15),
    CHECK ( email IS NOT NULL OR telephone IS NOT NULL )/* je fais ca car on veut au moin un des deux */
);

create table formation (
                           id_formation INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                           intitule VARCHAR(100) UNIQUE NOT NULL ,
                           obligatoire BOOLEAN NOT NULL ,
                           duree_validite_mois INT
);

create table role(
                     id_role INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                     libelle VARCHAR(50) UNIQUE NOT NULL
);

create table ressource(
                          id_ressource INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                          libelle VARCHAR(50) UNIQUE NOT NULL
);

create table don(
                    id_don INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                    nom_donateur VARCHAR(100),
                    montant DECIMAL(10,2)NOT NULL ,
                    date_don DATE NOT NULL
);

create table session(
    id_session INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    date_session DATE NOT NULL ,
    nb_places INT NOT NULL ,
    id_formation  INT NOT NULL REFERENCES formation(id_formation)
);

create table compte(
    id_compte INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    identifiant VARCHAR(100) UNIQUE NOT NULL ,
    mot_de_passe_hash VARCHAR NOT NULL ,
    id_benevole INT UNIQUE NOT NULL REFERENCES  benevole(id_benevole)
);

create table adhesion(
    id_adhesion INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY ,
    annee INT NOT NULL ,
    montant DECIMAL(10,2) NOT NULL ,
    date_paiement DATE ,
    id_participant INT not null REFERENCES  participant(id_participant)
);

create table activite(
    id_activite INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY ,
    intitule VARCHAR(100) NOT NULL ,
    date_activite DATE NOT NULL ,
    heure_debut TIME NOT NULL ,
    heure_fin TIME NOT NULL ,
    capacite_max INT NOT NULL ,
                    CONSTRAINT capacite_mini check ( capacite_max>0 ),
    format VARCHAR(20) NOT NULL  CONSTRAINT valeur_format CHECK ( format IN('sur_place', 'visio' ,'hybride' )),
    statut VARCHAR(20) NOT NULL  CONSTRAINT valeur_statut CHECK ( statut IN('prevue', 'modifiee', 'annulee', 'terminee')),
    description VARCHAR(500) ,
    nb_benevoles_requis INT,
    lien_visio VARCHAR(255),
    materiel_necessaire VARCHAR(255),
    id_type INT NOT NULL REFERENCES  type_activite(id_type),
    id_referent INT NOT NULL REFERENCES benevole(id_benevole),
    id_lieu INT REFERENCES lieu(id_lieu),
                    CONSTRAINT lieu_si_presentiel CHECK ( format = 'visio' or id_lieu  IS NOT NULL ) ,
                    CONSTRAINT pas_en_visio CHECK ( format !='visio' or id_lieu is NULL ),
    id_thematique INT REFERENCES thematique(id_thematique)
);

create table historique_modif(
    id_modification INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY ,
    date_modification DATE NOT NULL ,
    element_modifie VARCHAR(100) NOT NULL ,
    motif VARCHAR(255),
    id_activite INT NOT NULL REFERENCES activite(id_activite)
);

create table notification (
    id_notification INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY ,
    objet  VARCHAR(100) NOT NULL ,
    canal VARCHAR(20) NOT NULL,
                          CONSTRAINT moyen_communication check ( canal = 'mail' or  canal ='sms' ),
    date_envoi DATE NOT NULL ,
    date_lecture DATE ,
    id_benevole INT REFERENCES benevole(id_benevole),
    id_participant INT  REFERENCES participant(id_participant),
                        CONSTRAINT benevole_participant CHECK ( id_participant is not null AND id_benevole is null
                            OR  id_participant  is null AND id_benevole is not null   ),
    id_activite INT REFERENCES activite(id_activite)
);

create table journal(
    id_acces INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY ,
    date_acces DATE NOT NULL ,
    finalite VARCHAR(255),
    id_compte INT NOT NULL REFERENCES compte(id_compte),
    id_ressource INT NOT NULL REFERENCES ressource(id_ressource)
);


create table inscription (
    id_participant INT NOT NULL,
    id_activite INT NOT NULL,
    date_inscription DATE DEFAULT CURRENT_DATE not null ,
    statut_inscription VARCHAR(20) NOT NULL,
                         CONSTRAINT valeur_inscription CHECK (statut_inscription IN ('inscrit' , 'liste_attente' , 'annule' , 'desiste')),
    rang_attente INT,
    date_annulation DATE,
    present BOOLEAN,
    PRIMARY KEY (id_participant, id_activite),

    CONSTRAINT fk_inscription_participant FOREIGN KEY (id_participant) REFERENCES participant(id_participant),
    CONSTRAINT fk_inscription_activite FOREIGN KEY (id_activite) REFERENCES activite(id_activite)
);

create table disponibilite (
    id_benevole INT NOT NULL ,
    id_activite INT NOT NULL ,
    reponse BOOLEAN NOT NULL ,
    date_saisie DATE NOT NULL ,
    PRIMARY KEY (id_benevole,id_activite),
    CONSTRAINT fk_disponibilite_benevole  FOREIGN KEY (id_benevole) REFERENCES benevole(id_benevole),
    CONSTRAINT fk_disponibilite_activite FOREIGN KEY (id_activite) REFERENCES activite(id_activite)
);

create table affectation (
    id_benevole INT NOT NULL ,
    id_activite INT NOT NULL ,
    role VARCHAR(20) NOT NULL,
        CONSTRAINT valeur_role CHECK (role IN ('accueil' , 'animation')),
    presence_confirmee BOOLEAN NOT NULL DEFAULT FALSE,
    tache VARCHAR(100),
    PRIMARY KEY (id_benevole,id_activite),
    CONSTRAINT fk_affectation_benevole FOREIGN KEY (id_benevole) REFERENCES benevole(id_benevole),
    CONSTRAINT fk_affectation_activite FOREIGN KEY (id_activite) REFERENCES activite(id_activite)
);

create table participation (
    id_benevole INT NOT NULL ,
    id_session INT NOT NULL ,
    statut_presence VARCHAR(20),
    evaluation VARCHAR(500),
    acquis_valides BOOLEAN,
    PRIMARY KEY (id_benevole,id_session),
    CONSTRAINT fk_participation_benevole FOREIGN KEY (id_benevole) REFERENCES benevole(id_benevole),
    CONSTRAINT fk_participation_session FOREIGN KEY (id_session) REFERENCES session(id_session)
);

create table autorisation (
    id_role INT NOT NULL ,
    id_ressource INT NOT NULL ,
    niveau_acces VARCHAR(20) NOT NULL,
                          CONSTRAINT valeur_niveau_acces check ( niveau_acces IN ('lecture', 'modification')),
    finalite_autorisee VARCHAR(255),
    PRIMARY KEY (id_role,id_ressource),
    CONSTRAINT fk_autorisation_role FOREIGN KEY (id_role) REFERENCES role(id_role),
    CONSTRAINT fk_autorisation_ressource FOREIGN KEY (id_ressource) REFERENCES ressource(id_ressource)
);

create table a_pour_role(
    id_compte INT NOT NULL ,
    id_role INT NOT NULL ,
    PRIMARY KEY (id_compte,id_role),
    CONSTRAINT fk_a_pour_role_compte FOREIGN KEY (id_compte) REFERENCES compte(id_compte),
    CONSTRAINT fk_a_pour_role_role FOREIGN KEY (id_role) REFERENCES role(id_role)
);

create table possede(
    id_benevole INT NOT NULL ,
    id_competence INT NOT NULL ,
    PRIMARY KEY (id_benevole,id_competence),
    CONSTRAINT fk_possede_benevole FOREIGN KEY (id_benevole) REFERENCES benevole(id_benevole),
    CONSTRAINT fk_possede_competence FOREIGN KEY (id_competence) REFERENCES competence(id_competence)

);

create table exige (
    id_activite INT NOT NULL ,
    id_competence INT NOT NULL ,
    PRIMARY KEY (id_activite,id_competence),
    CONSTRAINT fk_exige_activite FOREIGN KEY (id_activite) REFERENCES activite(id_activite),
    CONSTRAINT fk_exige_competence FOREIGN KEY (id_competence) REFERENCES competence(id_competence)
);

create table exige_formation (
    id_formation INT NOT NULL ,
    id_activite INT NOT NULL ,
    PRIMARY KEY (id_formation,id_activite),
    CONSTRAINT fk_exige_formation_formation FOREIGN KEY (id_formation) REFERENCES formation (id_formation),
    CONSTRAINT fk_exige_formation_formation_activite FOREIGN KEY (id_activite) REFERENCES activite(id_activite )
);