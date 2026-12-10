<?php

    function repondre_json($donnee,$code=200)
    {
        http_response_code($code);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($donnee,JSON_UNESCAPED_UNICODE);/* je rajoute JSON_UNESCAPED_UNICODE pour les accents */
        exit;
    }

    function erreur($code,$message)
    {
        repondre_json(['erreur'=>$message],$code);

    }

    function lire_json(){
        $texte = file_get_contents('php://input');
        $json = json_decode($texte,true);
        if(!is_array($json)){
            erreur(400,"JSON invalide");
        }
        return $json;
    }

    /* a appeler en haut des API reservees aux benevoles : renvoie 401 si personne n'est connecte,
       sinon renvoie le benevole connecte (id_compte, id_benevole, prenom, nom) */
    function exiger_connexion()
    {
        if (!isset($_SESSION['benevole'])) {
            erreur(401, 'Connexion requise');
        }
        return $_SESSION['benevole'];
    }
