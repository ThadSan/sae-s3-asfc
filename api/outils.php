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

    if (!function_exists('exiger_connexion')) {
        function exiger_connexion() {}
    }