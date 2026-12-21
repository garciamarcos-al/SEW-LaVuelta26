<?php
    declare(strict_types= 1);
    require_once __DIR__ . DIRECTORY_SEPARATOR . 'php' . DIRECTORY_SEPARATOR . 'controladorClasificaciones.php';
    $controlador = new ControladorClasificaciones();
    $contenidoMain = $controlador->obtenerContenidoMain();
?>
<!DOCTYPE HTML>
<html lang="es">
<head>
    <!-- Datos que describen el documento -->
    <meta charset="UTF-8" />
    <title>LaVuelta2026: Clasificaciones</title>

    <meta name="author" content="Marcos García Álvarez" />
    <meta name="description" content="Documento clasificaciones del proyecto LaVuelta2026" />

    <meta name ="viewport" content ="width=device-width, initial-scale=1.0" />

    <!--Enlace a las hojas de estilo-->
    <link rel="stylesheet" type="text/css" href="estilo/estilo.css" />
    <link rel="stylesheet" type="text/css" href="estilo/layout.css" />
    <link rel="icon" type="image/png" href="./multimedia/favicon.png" />

    <script src="js/menu.js" defer></script>
    <script src="js/buscador.js" defer></script>
</head>

<body>
   <header>
    <h1><a href="index.html" title="Página de inicio">LaVuelta2026</a></h1>
    <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>
    <nav>
    <a href="index.html" title="Página de inicio">Inicio</a>
    <a href="ciclista.html" title="Datos del ciclista">Ciclista</a>
    <a href="equipo.html" title="Datos del equipo">Equipo</a>
    <a href="etapa.html" title="Datos de la etapa">Etapa</a>
    <a href="meteorologia.html" title="Datos de la meteorología">Meteorología</a>
    <a href="clasificaciones.php" title="Datos de la clasificación" aria-current="page">Clasificaciones</a>
    <a href="juegos.html" title="Minijuego de la vuelta">Juegos</a>
    <a href="ayuda.html" title="Información acerca de la página">Ayuda</a>
   </nav>
   </header>
    <nav aria-label="migas">
    <ol>
        <li><a href="index.html" title="Página de inicio">Inicio</a></li>
        <li>>></li>
        <li>Clasificaciones</li>
    </ol>
    </nav>
   <!-- Herramientas -->
   <div>
        <search>
        <img src="./multimedia/buscador.png" alt="icono lupa" width="16" height="16" />
        <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar..." />
        </search>
        <a href="php/admin.php" title="Área de administración"><img src="./multimedia/admin.png" alt="icono admin" width="16" height="16" />Admin</a>
    </div>
   <main>
    <h2>Clasificaciones</h2>
    <?= $contenidoMain ?>
    </main>
    <footer>
    <p>Marcos García Álvarez</p>
    <address><a href="mailto:UO305940@uniovi.es">UO305940@uniovi.es</a></address>
   </footer>
</body>
</html>
