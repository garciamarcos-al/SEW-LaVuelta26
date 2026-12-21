<?php
declare(strict_types=1);
require_once __DIR__ . DIRECTORY_SEPARATOR . 'controladorAdmin.php';
$controlador = new ControladorAdmin();
//Invocar al metodo para obtener el contenido completo que se incorpora a <main> de Clasificaciones
$contenidoMain = $controlador->obtenerContenidoMain();
?>

<!DOCTYPE HTML>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>LaVuelta2026: Administración</title>

    <meta name="author" content="Marcos García Álvarez">
    <meta name="description" content="Administración de LaVuelta2026">
    
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <link rel="icon" type="image/png" href="../multimedia/favicon.png">
    <link rel="stylesheet" type="text/css" href="../estilo/estilo.css">
    <link rel="stylesheet" type="text/css" href="../estilo/layout.css">

    <script src="../js/buscador.js" defer></script>
    <script src="../js/menu.js" defer></script>
</head>

<body>

<header>
    
    <h1><a href="../index.html" title="Página de inicio">LaVuelta2026</a></h1>
    <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>
    <nav>
    <a href="../index.html" title="Página de inicio">Inicio</a>
    <a href="../ciclista.html" title="Datos del ciclista">Ciclista</a>
    <a href="../equipo.html" title="Datos del equipo">Equipo</a>
    <a href="../etapa.html" title="Datos de la etapa">Etapa</a>
    <a href="../meteorologia.html" title="Datos de la meteorología">Meteorología</a>
    <a href="../clasificaciones.php" title="Datos de la clasificación">Clasificaciones</a>
    <a href="../juegos.html" title="Minijuego de la vuelta">Juegos</a>
    <a href="../ayuda.html" title="Información acerca de la página">Ayuda</a>
    <a href="admin.php" title="Administración" aria-current="page">Admin</a>
   </nav>
    
</header>

<nav aria-label="migas">
    <ol>
        <li><a href="../index.html" title="Página de inicio">Inicio</a></li>
        <li>>></li>
        <li>Administración</li>
    </ol>
</nav>
<!-- Herramientas -->
<div>
    <search>
    <img src="../multimedia/buscador.png" alt="icono lupa" width="16" height="16" />
    <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar..." />

    </search>
    <a href="admin.php" title="Área de administración"><img src="../multimedia/admin.png" alt="icono admin" width="16" height="16" />Admin</a>
</div>

<main>
    <?= $contenidoMain ?>
</main>

<footer>
    <p>Marcos García Álvarez</p>
    <address><a href="mailto:UO305940@uniovi.es">UO305940@uniovi.es</a></address> 
</footer>

</body>
</html>
