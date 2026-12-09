<?php
require __DIR__ . '/db.php';
require __DIR__ . '/outils.php';

$methode = $_SERVER['REQUEST_METHOD'];
$adresse = $_SERVER['REQUEST_URI'];
$chemin = parse_url($adresse, PHP_URL_PATH);

$chemin = str_replace('/api/', '', $chemin);
$morceaux = explode('/', trim($chemin, '/'));

$ressource = $morceaux[0];
$id = $morceaux[1] ?? null;

$routes = [
    'GET activites' => 'activites.php',
    'POST activites' => 'gestion_activites.php',
    'PUT activites'  => 'gestion_activites.php',
    'GET benevoles'     => 'benevoles.php',
    'POST affectations' => 'affectations.php',
];

$cle = $methode . ' ' . $ressource;

if (isset($routes[$cle])) {
    require __DIR__ . '/' . $routes[$cle];
} else {
    erreur(404, 'Route inconnue');
}
