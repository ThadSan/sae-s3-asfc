INSERT INTO type_activite(libelle) VALUES
                                    ('Atelier pacing'),
                                    ('Groupe de parole'),
                                    ('Permanence téléphonique'),
                                    ('Conférence médicale'),
                                    ('Réunion régionale'),
                                    ('Sensibilisation');

INSERT INTO thematique(libelle)VALUES
                                   ('Pacing et gestion de l''énergie'),
                                   ('Démarches administratives'),
                                   ('Sommeil'),
                                   ('Douleur chronique'),
                                   ('Vie quotidienne');

INSERT INTO competence(intitule)VALUES
                                    ('Écoute active'),
                                    ('Animation de groupe'),
                                    ('Accueil téléphonique'),
                                    ('Informatique / visio'),
                                    ('Connaissance des démarches MDPH');

INSERT INTO lieu (nom_salle, adresse, capacite) VALUES
    ('Maison des Associations - salle 2', '3 bis rue Guigonis, 06300 Nice', 30),
    ('Salle municipale Paris 11e',        '10 rue de la Roquette, 75011 Paris', 40),
    ('Espace associatif Lyon 3e',         '25 avenue Félix Faure, 69003 Lyon', 15);

INSERT INTO formation (intitule, obligatoire, duree_validite_mois) VALUES
    ('Écoute bienveillante',          true,  24),
    ('Animer un groupe de parole',    true,  24),
    ('Le pacing expliqué',            false, NULL),
    ('RGPD et confidentialité',       true,  12);

INSERT INTO role (libelle) VALUES
    ('presidente'),
    ('responsable_ateliers'),
    ('responsable_formations'),
    ('tresorier');

INSERT INTO ressource (libelle) VALUES
    ('fiches_benevoles'),
    ('evaluations_formation'),
    ('adhesions');

INSERT INTO benevole (nom, prenom, email, date_arrivee, adresse, telephone, centres_interet) VALUES
    ('Lefort',   'Bernard', 'bernard.lefort@exemple.fr',  '2019-03-01', NULL, '06 00 00 00 01', 'Écoute, pacing'),
    ('Garnier',  'Robert',  'robert.garnier@exemple.fr',  '2020-09-15', NULL, '06 00 00 00 02', NULL),
    ('Morel',    'Isy',     'isy.morel@exemple.fr',       '2021-01-10', NULL, '06 00 00 00 03', 'Démarches MDPH'),
    ('Petit',    'Arnaud',  'arnaud.petit@exemple.fr',    '2022-05-20', NULL, '06 00 00 00 04', 'Informatique'),
    ('Bernard',  'Sophie',  'sophie.bernard@exemple.fr',  '2015-02-01', NULL, '06 00 00 00 05', NULL),
    ('Roux',     'Julien',  'julien.roux@exemple.fr',     '2018-06-12', NULL, '06 00 00 00 06', 'Animation de groupe'),
    ('Fontaine', 'Claire',  'claire.fontaine@exemple.fr', '2017-11-03', NULL, '06 00 00 00 07', 'Formation'),
    ('Dubois',   'Marc',    'marc.dubois@exemple.fr',     '2016-04-18', NULL, '06 00 00 00 08', NULL);

INSERT INTO participant (nom, prenom, email, telephone) VALUES
    ('Martin',   'Lucie',    'lucie.martin@exemple.fr',    NULL),
    ('Durand',   'Thomas',   'thomas.durand@exemple.fr',   '06 00 00 01 02'),
    ('Leroy',    'Emma',     'emma.leroy@exemple.fr',      NULL),
    ('Moreau',   'Hugo',     'hugo.moreau@exemple.fr',     NULL),
    ('Simon',    'Léa',      'lea.simon@exemple.fr',       '06 00 00 01 05'),
    ('Laurent',  'Nathan',   'nathan.laurent@exemple.fr',  NULL),
    ('Michel',   'Chloé',    'chloe.michel@exemple.fr',    NULL),
    ('Garcia',   'Louis',    'louis.garcia@exemple.fr',    NULL),
    ('David',    'Manon',    NULL,                         '06 00 00 01 09'),
    ('Bertrand', 'Jules',    'jules.bertrand@exemple.fr',  NULL),
    ('Robert',   'Camille',  'camille.robert@exemple.fr',  NULL),
    ('Richard',  'Paul',     NULL,                         '06 00 00 01 12');

INSERT INTO don (nom_donateur, montant, date_don) VALUES
    ('Famille Martin', 50.00,  '2025-05-12'),
    (NULL,             20.00,  '2025-11-21'),
    ('Jean Perrin',    100.00, '2026-01-08'),
    ('Entreprise Exemple', 500.00, '2026-03-15'),
    (NULL,             10.00,  '2026-05-12'),
    ('Anne Colin',     35.00,  '2026-10-02');

INSERT INTO session (date_session, nb_places, id_formation) VALUES
    ('2026-06-10', 10, 1),
    ('2026-09-15',  8, 2),
    ('2026-12-15', 15, 4),
    ('2027-01-20', 20, 3);

INSERT INTO compte (identifiant, mot_de_passe_hash, id_benevole) VALUES
    ('s.bernard',  '$2y$12$RKYq0MRVSqRGTshc8F0rduQsPxXvT1zsTKGdTsR74vZDb3EhyclHS', 5),
    ('j.roux',     '$2y$12$RKYq0MRVSqRGTshc8F0rduQsPxXvT1zsTKGdTsR74vZDb3EhyclHS', 6),
    ('c.fontaine', '$2y$12$RKYq0MRVSqRGTshc8F0rduQsPxXvT1zsTKGdTsR74vZDb3EhyclHS', 7),
    ('m.dubois',   '$2y$12$RKYq0MRVSqRGTshc8F0rduQsPxXvT1zsTKGdTsR74vZDb3EhyclHS', 8);

INSERT INTO adhesion (annee, montant, date_paiement, id_participant) VALUES
    (2025, 35.00, '2025-01-15', 1),
    (2025, 10.00, '2025-02-03', 2),
    (2025, 50.00, '2025-03-20', 6),
    (2026, 35.00, '2026-01-12', 1),
    (2026, 10.00, '2026-01-30', 2),
    (2026, 35.00, '2026-02-14', 3),
    (2026, 50.00, '2026-03-01', 6),
    (2026, 35.00, '2026-04-09', 7),
    (2026, 10.00, NULL,         9),
    (2026, 35.00, NULL,        10);

INSERT INTO activite (intitule, date_activite, heure_debut, heure_fin, capacite_max, format, statut,
                      description, nb_benevoles_requis, lien_visio, materiel_necessaire,
                      id_type, id_referent, id_lieu, id_thematique) VALUES

    ('Atelier pacing : gérer son énergie au quotidien', '2027-01-14', '14:00', '15:30', 3, 'visio', 'prevue',
     'Atelier en petit groupe pour apprendre à doser ses efforts.', 2, 'https://visio.exemple.fr/pacing', NULL,
     1, 6, NULL, 1),

    ('Groupe de parole de Nice', '2027-01-21', '18:00', '20:00', 12, 'sur_place', 'modifiee',
     'Échanges entre malades et proches, animés par un bénévole formé.', 2, NULL, 'Chaises en cercle',
     2, 6, 1, 5),

    ('Conférence : douleur chronique et EM/SFC', '2027-02-04', '18:30', '20:00', 40, 'hybride', 'prevue',
     'Intervention d''un médecin, suivie de questions.', 3, 'https://visio.exemple.fr/conference', 'Vidéoprojecteur, micro',
     4, 5, 2, 4),

    ('Réunion régionale Île-de-France', '2027-01-28', '14:00', '17:00', 25, 'sur_place', 'annulee',
     'Rencontre des adhérents de la région.', 2, NULL, NULL,
     5, 6, 2, 5),

    ('Permanence téléphonique du lundi',   '2026-12-07', '14:00', '16:00', 10, 'visio', 'prevue', 'Accueil téléphonique, toutes régions.', 1, NULL, NULL, 3, 1, NULL, NULL),
    ('Permanence téléphonique du mardi',   '2026-12-08', '14:00', '17:00', 10, 'visio', 'prevue', 'Accueil téléphonique, toutes régions.', 1, NULL, NULL, 3, 2, NULL, NULL),
    ('Permanence téléphonique du mercredi','2026-12-09', '14:00', '17:00', 10, 'visio', 'prevue', 'Accueil téléphonique, toutes régions.', 1, NULL, NULL, 3, 3, NULL, NULL),
    ('Permanence téléphonique du samedi',  '2026-12-12', '14:00', '16:00', 10, 'visio', 'prevue', 'Accueil téléphonique, toutes régions.', 1, NULL, NULL, 3, 4, NULL, NULL),

    ('Atelier pacing d''automne', '2026-10-15', '14:00', '15:30', 10, 'visio', 'terminee',
     NULL, 1, 'https://visio.exemple.fr/pacing', NULL, 1, 6, NULL, 1),
    ('Groupe de parole de Nice', '2026-11-05', '18:00', '20:00', 12, 'sur_place', 'terminee',
     NULL, 2, NULL, NULL, 2, 6, 1, 5),
    ('Sensibilisation des soignants à Lyon', '2026-09-20', '09:30', '12:00', 15, 'sur_place', 'terminee',
     'Présentation de l''EM/SFC à une équipe soignante.', 2, NULL, 'Plaquettes ASFC', 6, 5, 3, 4);

INSERT INTO historique_modif (date_modification, element_modifie, motif, id_activite) VALUES
    ('2026-11-20', 'lieu',   'Salle indisponible : déplacement à la Maison des Associations', 2),
    ('2026-11-25', 'statut', 'Annulation : intervenant malade', 4);

INSERT INTO inscription (id_participant, id_activite, date_inscription, statut_inscription, rang_attente, date_annulation, present) VALUES

    (1, 1, '2026-11-20', 'inscrit',       NULL, NULL, NULL),
    (2, 1, '2026-11-21', 'inscrit',       NULL, NULL, NULL),
    (3, 1, '2026-11-22', 'inscrit',       NULL, NULL, NULL),
    (4, 1, '2026-11-24', 'liste_attente', 1,    NULL, NULL),
    (5, 1, '2026-11-26', 'liste_attente', 2,    NULL, NULL),

    (6, 2, '2026-11-18', 'inscrit',       NULL, NULL, NULL),
    (7, 2, '2026-11-19', 'inscrit',       NULL, NULL, NULL),
    (8, 2, '2026-11-19', 'annule',        NULL, '2026-11-28', NULL),

    (1,  3, '2026-11-27', 'inscrit', NULL, NULL, NULL),
    (10, 3, '2026-11-28', 'inscrit', NULL, NULL, NULL),

    (9, 4, '2026-11-10', 'annule', NULL, '2026-11-25', NULL),

    (2,  9,  '2026-10-01', 'inscrit', NULL, NULL, true),
    (3,  9,  '2026-10-02', 'inscrit', NULL, NULL, true),
    (6,  9,  '2026-10-03', 'inscrit', NULL, NULL, true),
    (11, 9,  '2026-10-05', 'inscrit', NULL, NULL, false),
    (7,  10, '2026-10-20', 'inscrit', NULL, NULL, true),
    (12, 10, '2026-10-22', 'desiste', NULL, '2026-11-04', NULL);

INSERT INTO possede (id_benevole, id_competence) VALUES
    (1, 1), (1, 3),
    (2, 1), (2, 3),
    (3, 3), (3, 5),
    (4, 3), (4, 4),
    (5, 1), (5, 2), (5, 5),
    (6, 2), (6, 4),
    (7, 1), (7, 2),
    (8, 5);

INSERT INTO exige (id_activite, id_competence) VALUES
    (1, 4), (2, 2), (5, 3), (6, 3), (7, 3), (8, 3);

INSERT INTO exige_formation (id_activite, id_formation) VALUES
    (2, 2),
    (5, 1), (6, 1), (7, 1), (8, 1);

INSERT INTO participation (id_benevole, id_session, statut_presence, evaluation, acquis_valides) VALUES
    (1, 1, 'present', 'Très à l''écoute', true),
    (2, 1, 'present', NULL, true),
    (3, 1, 'present', NULL, true),
    (4, 1, 'present', NULL, true),
    (5, 1, 'present', NULL, true),
    (6, 2, 'present', 'Animation claire et bienveillante', true),
    (7, 2, 'present', 'À consolider avant d''animer seule', false),
    (8, 3, 'inscrit', NULL, NULL),
    (6, 4, 'inscrit', NULL, NULL);

INSERT INTO disponibilite (id_benevole, id_activite, reponse, date_saisie) VALUES
    (6, 1, true,  '2026-11-15'), (4, 1, true,  '2026-11-16'),
    (6, 2, true,  '2026-11-15'), (7, 2, true,  '2026-11-16'), (2, 2, false, '2026-11-16'),
    (5, 3, true,  '2026-11-20'),
    (6, 4, true,  '2026-11-10'),
    (1, 5, true,  '2026-11-01'), (2, 6, true, '2026-11-01'), (3, 7, true, '2026-11-01'), (4, 8, true, '2026-11-01'),
    (6, 9, true,  '2026-09-30'), (6, 10, true, '2026-10-20'), (5, 11, true, '2026-09-01');

INSERT INTO affectation (id_benevole, id_activite, role, presence_confirmee, tache) VALUES
    (6, 1, 'animation', true,  'Animer l''atelier'),
    (4, 1, 'accueil',   false, 'Accueillir les participants en visio'),
    (6, 2, 'animation', true,  'Animer le groupe de parole'),
    (5, 3, 'animation', true,  'Présenter l''intervenant'),
    (6, 4, 'animation', false, NULL),
    (1, 5, 'accueil',   true,  'Répondre aux appels'),
    (2, 6, 'accueil',   true,  'Répondre aux appels'),
    (3, 7, 'accueil',   true,  'Répondre aux appels'),
    (4, 8, 'accueil',   true,  'Répondre aux appels'),
    (6, 9, 'animation', true,  'Animer l''atelier'),
    (6, 10, 'animation', true, 'Animer le groupe de parole'),
    (5, 11, 'animation', true, 'Présenter l''EM/SFC');

INSERT INTO a_pour_role (id_compte, id_role) VALUES
    (1, 1), (2, 2), (3, 3), (4, 4);

INSERT INTO autorisation (id_role, id_ressource, niveau_acces, finalite_autorisee) VALUES
    (1, 1, 'modification', 'Gestion des bénévoles'),
    (1, 2, 'lecture',      'Bilan annuel'),
    (1, 3, 'modification', 'Gestion des adhésions'),
    (2, 1, 'lecture',      'Affectation des bénévoles aux activités'),
    (3, 1, 'lecture',      'Suivi des habilitations'),
    (3, 2, 'modification', 'Saisie des évaluations de formation'),
    (4, 3, 'modification', 'Suivi des cotisations');

INSERT INTO notification (objet, canal, date_envoi, date_lecture, id_benevole, id_participant, id_activite) VALUES
    ('Annulation de la réunion régionale Île-de-France', 'mail', '2026-11-25', NULL,         NULL, 9, 4),
    ('Demande de disponibilité : groupe de parole',      'mail', '2026-11-14', '2026-11-15', 6, NULL, 2),
    ('Vous êtes en liste d''attente (rang 1)',          'mail', '2026-11-24', NULL,         NULL, 4, 1),
    ('Changement de salle : groupe de parole de Nice',   'sms',  '2026-11-20', '2026-11-20', NULL, 6, 2);

INSERT INTO journal (date_acces, finalite, id_compte, id_ressource) VALUES
    ('2026-11-15', 'Consultation des fiches pour affectation', 2, 1),
    ('2026-09-16', 'Saisie des évaluations de formation',      3, 2),
    ('2026-11-26', 'Suivi des cotisations 2026',               4, 3);
