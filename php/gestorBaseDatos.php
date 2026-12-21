<?php
/*
 * Clase GestorBaseDatos - Capa de Modelo y Persistencia (LaVuelta2026)
 * 
 * Gestiona la conexión con el servidor MySQL, la creación y mantenimiento de la
 * base de datos en Tercera Forma Normal (3FN), la importación de datos desde
 * ficheros heterogéneos (SQL, CSV, JSON y XML), la extracción web mediante scraping
 * y las consultas SQL necesarias para generar las clasificaciones oficiales de LaVuelta 2026.
 *
 * v1 - Jaime Solís Martínez 
 * v2 - B. Cristina Pelayo García-Bustelo
 */

declare(strict_types=1);
require_once __DIR__ . DIRECTORY_SEPARATOR . 'scraper.php';

class GestorBaseDatos
{
    /* URL base que contiene las clasificaciones para usar en el scraper */
    private string $urlBaseEtapa = "https://www.lavuelta.es/es/clasificaciones/etapa-";
    private string $server;
    private string $username;
    private string $password;
    private string $database;

    public function __construct()
    {
        $this->server = "localhost";
        $this->username = "DBUSERSEW";
        $this->password = "DBPSWDSEW";
        $this->database = "LaVuelta2026";
    }
    
    /* Establece una conexión con el servidor de bases de datos MySQL */
    private function conectarServidor(): mysqli
    {
        try {
            return new mysqli($this->server, $this->username, $this->password);
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con el servidor de base de datos: " . $e->getMessage());
        }
    }   

    /* Establece una conexión con la base de datos */
    private function conectarBaseDatos(): mysqli
    {
        try {
            $conexion = new mysqli($this->server, $this->username, $this->password, $this->database);
            $conexion->set_charset("utf8mb4"); /* Codificación de caracteres para nombres con tildes */
            return $conexion;
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con la base de datos '{$this->database}': " . $e->getMessage());
        }
    }

    /* Lee y valida el contenido de un archivo .sql ubicado en la carpeta scripts-SQL */
    private function leerScriptSQL(string $nombreScript): string
    {
        $ruta = __DIR__ . DIRECTORY_SEPARATOR . "scripts-SQL" . DIRECTORY_SEPARATOR . $nombreScript;

        if (!file_exists($ruta)) {
            throw new Exception("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false) {
            throw new Exception("No se pudo leer el contenido de '$ruta'.");
        }

        return $contenido;
    }

    /* TODO: Crea la base de datos y todas sus tablas ejecutando el script SQL inicial */
    /* Requiere control de excepciones y finally */
    public function crearBaseDatos(): string
    {
        $conexion = null;
        try {
            $conexion = $this->conectarServidor();
            $conexion->multi_query($this->leerScriptSQL("crearBD-Lavuelta2026.sql"));
            do {
                if ($resultado = $conexion->store_result()) $resultado->free();
                if (!$conexion->more_results()) break;
                if (!$conexion->next_result()) throw new RuntimeException($conexion->error);
            } while (true);
            return "Base de datos y tablas creadas correctamente.";
        } catch (Throwable $e) {
            return "Error al crear la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) $conexion->close();
        }
    }

    /* TODO: Elimina por completo la base de datos (estructura y datos) ejecutando el script SQL de borrado */
    /* Requiere control de excepciones y finally */
    public function borrarBaseDatos(): string
    {
        $conexion = null;
        try {
            $conexion = $this->conectarServidor();
            $conexion->query($this->leerScriptSQL("borrarBD-Lavuelta2026.sql"));
            return "Base de datos eliminada correctamente.";
        } catch (Throwable $e) {
            return "Error al borrar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) $conexion->close();
        }
    }
    
    /* TODO: Vacía el contenido de todas las tablas ejecutando el script SQL de reinicialización */
    /* Es necesario rereactivar las claves foráneas antes de finalizar el método */ 
    /* Requiere control de excepciones y finally */
    public function inicializarBaseDatos(): string
    {
        $conexion = null;
        try {
            $conexion = $this->conectarServidor();
            $conexion->multi_query($this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql"));
            do {
                if ($resultado = $conexion->store_result()) $resultado->free();
                if (!$conexion->more_results()) break;
                if (!$conexion->next_result()) throw new RuntimeException($conexion->error);
            } while (true);
            $conexion->query("SET FOREIGN_KEY_CHECKS = 1");
            return "Base de datos reinicializada correctamente.";
        } catch (Throwable $e) {
            if ($conexion instanceof mysqli) {
                try { $conexion->query("SET FOREIGN_KEY_CHECKS = 1"); } catch (Throwable $ignorado) { }
            }
            return "Error al reinicializar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) $conexion->close();
        }
    }
    
    /* TODO: Carga la información de las 21 etapas de la carrera desde el archivo en formato CSV (etapas.csv) */
    /* Requiere control de excepciones y finally */
    public function cargarCSV(): string
    {
        $archivo = __DIR__ . DIRECTORY_SEPARATOR . "etapas.csv";
        $fp = null; $conexion = null; $sentencia = null;
        try {
            if (!is_file($archivo) || ($fp = fopen($archivo, "r")) === false) throw new RuntimeException("No se pudo abrir etapas.csv.");
            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarEtapa.sql"));
            fgetcsv($fp, 0, ";");
            $conexion->begin_transaction();
            $cantidad = 0;
            while (($fila = fgetcsv($fp, 0, ";")) !== false) {
                if (count($fila) < 5) continue;
                $numero = (int)$fila[0]; $fecha = trim($fila[1]);
                $salida = trim($fila[2]); $llegada = trim($fila[3]);
                $km = (float)str_replace(",", ".", preg_replace('/[^0-9,.]/', "", $fila[4]));
                if ($numero < 1 || $numero > 21 || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha)) continue;
                $sentencia->bind_param("isssd", $numero, $fecha, $salida, $llegada, $km);
                $sentencia->execute(); $cantidad++;
            }
            $conexion->commit();
            return "$cantidad etapas cargadas desde CSV.";
        } catch (Throwable $e) {
            if ($conexion instanceof mysqli) $conexion->rollback();
            return "Error al cargar etapas: " . $e->getMessage();
        } finally {
            if ($sentencia instanceof mysqli_stmt) $sentencia->close();
            if ($conexion instanceof mysqli) $conexion->close();
            if (is_resource($fp)) fclose($fp);
        }
    }

    /* TODO: Carga los equipos y sus corredores desde el archivo en formato JSON (lavuelta.json) */
    /* Requiere control de excepciones y finally */
    public function cargarJSON(): string
    {
        $conexion = null; $insertarEquipo = null; $insertarCorredor = null;
        try {
            $ruta = dirname(__DIR__) . DIRECTORY_SEPARATOR . "js" . DIRECTORY_SEPARATOR . "lavuelta.json";
            $contenido = file_get_contents($ruta);
            if ($contenido === false) throw new RuntimeException("No se pudo leer lavuelta.json.");
            $datos = json_decode($contenido, true, 512, JSON_THROW_ON_ERROR);
            if (empty($datos["equipos"]) || !is_array($datos["equipos"])) throw new RuntimeException("El JSON no contiene equipos.");
            $conexion = $this->conectarBaseDatos();
            $insertarEquipo = $conexion->prepare($this->leerScriptSQL("insertarEquipo.sql"));
            $insertarCorredor = $conexion->prepare($this->leerScriptSQL("insertarCorredor.sql"));
            $conexion->begin_transaction(); $idEquipo = 0; $equipos = 0; $corredores = 0;
            foreach ($datos["equipos"] as $equipo) {
                $idEquipo++;
                $codigo = (string)$equipo["codigo_uci"]; $nombre = (string)$equipo["nombre"];
                $insertarEquipo->bind_param("iss", $idEquipo, $codigo, $nombre); $insertarEquipo->execute(); $equipos++;
                foreach (($equipo["corredores"] ?? []) as $ciclista) {
                    $dorsal = (int)$ciclista["dorsal"];
                    $nombreCiclista = trim(($ciclista["nombre"] ?? "") . " " . ($ciclista["apellidos"] ?? ""));
                    $nacionalidad = (string)($ciclista["nacionalidad_codigo"] ?? "UNK");
                    $insertarCorredor->bind_param("issi", $dorsal, $nombreCiclista, $nacionalidad, $idEquipo);
                    $insertarCorredor->execute(); $corredores++;
                }
            }
            $conexion->commit();
            return "$equipos equipos y $corredores corredores cargados desde JSON.";
        } catch (Throwable $e) {
            if ($conexion instanceof mysqli) $conexion->rollback();
            return "Error al cargar equipos y corredores: " . $e->getMessage();
        } finally {
            if ($insertarEquipo instanceof mysqli_stmt) $insertarEquipo->close();
            if ($insertarCorredor instanceof mysqli_stmt) $insertarCorredor->close();
            if ($conexion instanceof mysqli) $conexion->close();
        }
    }

    /* TODO: Carga los abandonos de la carrera desde el archivo en formato XML (abandonos.xml) */
    /* Requiere control de excepciones y finally */
    public function cargarXML(): string
    {
        $conexion = null; $sentencia = null;
        try {
            $ruta = __DIR__ . DIRECTORY_SEPARATOR . "abandonos.xml";
            $xml = simplexml_load_file($ruta);
            if ($xml === false) throw new RuntimeException("No se pudo analizar abandonos.xml.");
            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarAbandono.sql"));
            $conexion->begin_transaction(); $cantidad = 0;
            foreach ($xml->etapa as $etapa) {
                $numero = (int)$etapa["numero"];
                foreach ($etapa->abandono as $abandono) {
                    $dorsal = (int)$abandono["dorsal"]; $motivo = trim((string)$abandono);
                    $sentencia->bind_param("iis", $dorsal, $numero, $motivo);
                    $sentencia->execute(); $cantidad++;
                }
            }
            $conexion->commit();
            return "$cantidad abandonos cargados desde XML.";
        } catch (Throwable $e) {
            if ($conexion instanceof mysqli) $conexion->rollback();
            return "Error al cargar abandonos: " . $e->getMessage();
        } finally {
            if ($sentencia instanceof mysqli_stmt) $sentencia->close();
            if ($conexion instanceof mysqli) $conexion->close();
        }
    }

    /* TODO */
    /* Llama al scraper para obtener los corredores clasificados en una etapa concreta */
    /* Para la etapa 21 los datos se leen de etapa21.csv */
    /* Requiere control de excepciones y finally en la lectura del fichero csv */
    private function descargarDatosEtapa(int $numEtapa): array
    {

        if ($numEtapa === 21) {
            $archivo = null;
            try {
                $ruta = __DIR__ . "/etapa21.csv";
                if (($archivo = fopen($ruta, "r")) === false) throw new RuntimeException("No se pudo abrir etapa21.csv.");
                fgetcsv($archivo, 0, ";"); $filas = [];
                while (($fila = fgetcsv($archivo, 0, ";")) !== false) {
                    if (count($fila) < 8) continue;
                    $filas[] = ["dorsal" => (int)$fila[2], "posicion" => (int)$fila[0], "tiempo" => trim($fila[4]), "bonificacion" => trim($fila[6]), "penalizacion" => trim($fila[7])];
                }
                return $filas;
            } finally {
                if (is_resource($archivo)) fclose($archivo);
            }
        }
        $scraper = new ScraperVuelta($this->urlBaseEtapa . $numEtapa);
        $filas = [];
        foreach ($scraper->procesar() as $corredor) {
            $fila = $corredor->toArray();
            if ((int)$fila[2] < 1 || (int)$fila[0] < 1) continue;
            $filas[] = ["dorsal" => (int)$fila[2], "posicion" => (int)$fila[0], "tiempo" => $fila[4], "bonificacion" => $fila[6], "penalizacion" => $fila[7]];
        }
        return $filas;
    }
    
    /* TODO: Vacía las clasificaciones previas y carga desde la etapa 1 hasta la etapa indicada utilizando el método descargarDatosEtapa */
    /* Se debe configurar el tiempo limite con set_time_limit para evitar el limite de tiempo de PHP para operaciones largas */
    /* Requiere control de excepciones y finally */
    public function obtenerClasificacionEtapas(int $etapa): string
    {
        $conexion = null; $sentencia = null;
        try {
            if ($etapa < 1 || $etapa > 21) throw new InvalidArgumentException("El número de etapa debe estar entre 1 y 21.");
            set_time_limit(300);
            $cargas = [];
            for ($n = 1; $n <= $etapa; $n++) $cargas[$n] = $this->descargarDatosEtapa($n);
            $conexion = $this->conectarBaseDatos();
            $conexion->begin_transaction();
            $conexion->query($this->leerScriptSQL("vaciarClasificacionEtapa.sql"));
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarClasificacionEtapa.sql"));
            $cantidad = 0;
            foreach ($cargas as $n => $filasEtapa) {
                foreach ($filasEtapa as $fila) {
                    $dorsal = $fila["dorsal"]; $posicion = $fila["posicion"];
                    $tiempo = $this->tiempoEnSegundos($fila["tiempo"]);
                    $bonificacion = $this->tiempoEnSegundos($fila["bonificacion"]);
                    $penalizacion = $this->tiempoEnSegundos($fila["penalizacion"]);
                    $sentencia->bind_param("iiiiii", $n, $dorsal, $posicion, $tiempo, $bonificacion, $penalizacion);
                    $sentencia->execute(); $cantidad++;
                }
            }
            $conexion->commit();
            return "$cantidad resultados cargados hasta la etapa $etapa.";
        } catch (Throwable $e) {
            if ($conexion instanceof mysqli) $conexion->rollback();
            return "Error al cargar clasificaciones: " . $e->getMessage();
        } finally {
            if ($sentencia instanceof mysqli_stmt) $sentencia->close();
            if ($conexion instanceof mysqli) $conexion->close();
        }
    }
    
    /* TODO: Método que abre una única conexión, detecta cual es la última etapa y devuelve todos los datos de las clasificaciones */
    /* Requiere control de excepciones y finally */
    public function obtenerDatosClasificaciones(): array
    {
        $conexion = null;
        try {
            $conexion = $this->conectarBaseDatos();
            $resultado = $conexion->query($this->leerScriptSQL("consultarUltimaEtapa.sql"));
            $etapa = (int)($resultado->fetch_assoc()["ultima"] ?? 0); $resultado->free();
            if ($etapa === 0) return ['etapaActual'=>0,'infoEtapa'=>'','etapa'=>[],'general'=>[],'equipos'=>[]];
            return [
                'etapaActual' => $etapa,
                'infoEtapa' => $this->obtenerInfoEtapa($conexion, $etapa),
                'etapa' => $this->obtenerClasificacionEtapaIndividual($conexion, $etapa),
                'general' => $this->obtenerClasificacionGeneral($conexion, $etapa),
                'equipos' => $this->obtenerClasificacionEquipos($conexion, $etapa)
            ];
        } finally {
            if ($conexion instanceof mysqli) $conexion->close();
        }
    }

    /* TODO: Devuelve el texto ("Salida > Llegada - dd/mm/aaaa") de una etapa concreta */
    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarInfoEtapa.sql"));
        try {
            $sentencia->bind_param("i", $etapa); $sentencia->execute();
            $fila = $sentencia->get_result()->fetch_assoc();
            if (!$fila) return "";
            return $fila["salida"] . " > " . $fila["llegada"] . " - " . date("d/m/Y", strtotime($fila["fecha"]));
        } finally { $sentencia->close(); }
    }

    /* TODO: Clasificación individual de una etapa concreta */
    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEtapa.sql"));
        try {
            $sentencia->bind_param("i", $etapa); $sentencia->execute(); $resultado=$sentencia->get_result(); $filas=[];
            while ($fila=$resultado->fetch_assoc()) { $fila["posicion"]=(int)$fila["posicion"]; $filas[]=$fila; }
            return $filas;
        } finally { $sentencia->close(); }
    }

    /* TODO: Clasificación general individual acumulada hasta $hastaEtapa */
    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionGeneral.sql"));
        try {
            $sentencia->bind_param("ii", $hastaEtapa, $hastaEtapa); $sentencia->execute(); $resultado=$sentencia->get_result(); $filas=[]; $posicion=1;
            while ($fila=$resultado->fetch_assoc()) {
                $fila["posicion"]=$posicion++;
                $fila["tiempo"]=$fila["tiempo_total"];
                $filas[]=$fila;
            }
            return $filas;
        } finally { $sentencia->close(); }
    }

    /* TODO: Clasificación general por equipos hasta $hastaEtapa (suma de los 3 mejores tiempos por etapa) */
    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEquipos.sql"));
        try {
            $sentencia->bind_param("i", $hastaEtapa); $sentencia->execute(); $resultado=$sentencia->get_result();
            $segundos=[];
            while ($fila=$resultado->fetch_assoc()) {
                $clave=(int)$fila["etapa"] . ":" . (int)$fila["id_equipo"];
                if (!isset($segundos[$clave])) $segundos[$clave]=["id"=>(int)$fila["id_equipo"],"codigo_uci"=>$fila["codigo_uci"],"equipo"=>$fila["equipo"],"tiempo"=>0,"cuenta"=>0];
                if ($segundos[$clave]["cuenta"] < 3) { $segundos[$clave]["tiempo"]+=(int)$fila["tiempo_segundos"]; $segundos[$clave]["cuenta"]++; }
            }
            $totales=[];
            foreach ($segundos as $fila) {
                $id=$fila["id"];
                if (!isset($totales[$id])) $totales[$id]=["codigo_uci"=>$fila["codigo_uci"],"equipo"=>$fila["equipo"],"segundos"=>0];
                $totales[$id]["segundos"]+=$fila["tiempo"];
            }
            uasort($totales, static fn($a,$b)=>$a["segundos"] <=> $b["segundos"]);
            $filas=[]; $posicion=1;
            foreach ($totales as $fila) $filas[]=["posicion"=>$posicion++,"codigo_uci"=>$fila["codigo_uci"],"equipo"=>$fila["equipo"],"tiempo"=>gmdate("H:i:s",$fila["segundos"])];
            return $filas;
        } finally { $sentencia->close(); }
    }


    /* Convierte cadenas de tiempo ("04h 58' 01''", "B : 10''") a segundos enteros */
    private function tiempoEnSegundos(string $tiempo): int
    {
        $tiempo = trim(str_replace(['B :', 'P :', '+'], '', $tiempo));
        if (preg_match('/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/', $tiempo, $coincidencias)) {
            if (isset($coincidencias[3]) && $coincidencias[3] !== '') {
                return ((int)$coincidencias[1] * 3600) + ((int)$coincidencias[2] * 60) + (int)$coincidencias[3];
            }
            return ((int)$coincidencias[1] * 60) + (int)$coincidencias[2];
        }
        $limpio = trim(str_replace(['h', "''", "'"], ' ', $tiempo));

        if ($limpio === '' || $limpio === '-') {
            return 0;
        }

        $partes = array_map('intval', preg_split('/\s+/', $limpio));

        if (count($partes) === 3) {
            return ($partes[0] * 3600) + ($partes[1] * 60) + $partes[2];
        }
        if (count($partes) === 2) {
            return ($partes[0] * 60) + $partes[1];
        }

        return $partes[0] ?? 0;
    }

} // Fin de la clase GestorBaseDatos
