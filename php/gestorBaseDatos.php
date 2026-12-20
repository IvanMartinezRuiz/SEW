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
require_once 'scraper.php';

class GestorBaseDatos
{
    /* URL base que contiene las clasificaciones para usar en el scraper */
    private string $urlBaseEtapa = "https://www.lavuelta.es/es/clasificaciones/etapa-";

    /* Datos de conexión a la base de datos */
    private string $server;
    private string $username;
    private string $password;
    private string $database;

    public function __construct()
    {
        $this->server = "localhost";
        $this->username = "DBUSERSEW";
        $this->password = "DBPSWDSEW";
        $this->database = "lavuelta2026";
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
        $ruta = __DIR__ . "/scripts-SQL/" . $nombreScript;

        if (!file_exists($ruta)) {
            throw new Exception("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false) {
            throw new Exception("No se pudo leer el contenido de '$ruta'.");
        }

        return $contenido;
    }

    /* Crea la base de datos y todas sus tablas ejecutando el script SQL inicial */
    public function crearBaseDatos(): string
    {
        $conexion = null;
        try {
            // Paso 1: leer el script y conectarse al servidor
            $sql = $this->leerScriptSQL("crearBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();

            // Paso 2: ejecutar todas las sentencias del script, una tras otra
            $conexion->multi_query($sql);
            while ($conexion->more_results() && $conexion->next_result()) {
            }

            return "Base de datos creada correctamente.";
        } catch (Exception $e) {
            return "Error al crear la base de datos: " . $e->getMessage();
        } finally {
            // Paso 3: cerrar la conexión siempre
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Elimina por completo la base de datos (estructura y datos) ejecutando el script SQL de borrado */
    public function borrarBaseDatos(): string
    {
        $conexion = null;
        try {
            $sql = $this->leerScriptSQL("borrarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();

            $conexion->multi_query($sql);
            while ($conexion->more_results() && $conexion->next_result()) {
            }

            return "Base de datos borrada correctamente.";
        } catch (Exception $e) {
            return "Error al borrar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Vacía el contenido de todas las tablas ejecutando el script SQL de reinicialización */
    public function inicializarBaseDatos(): string
    {
        $conexion = null;
        try {
            $sql = $this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();

            $conexion->multi_query($sql);
            while ($conexion->more_results() && $conexion->next_result()) {
            }

            return "Base de datos reinicializada correctamente.";
        } catch (Exception $e) {
            return "Error al reinicializar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                // Reactivar las claves foráneas por si el script falló a mitad
                $conexion->query("SET FOREIGN_KEY_CHECKS = 1");
                $conexion->close();
            }
        }
    }
    
    /* Carga la información de las 21 etapas de la carrera desde el archivo en formato CSV (etapas.csv) */
    public function cargarCSV(): string
    {
        $conexion = null;
        $sentencia = null;
        $archivo = null;
        try {
            // Paso 1: preparar la sentencia de inserción
            $sql = $this->leerScriptSQL("insertarEtapa.sql");
            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($sql);

            // Paso 2: abrir el CSV y saltar la primera línea (los títulos)
            $archivo = fopen("etapas.csv", "r");
            if ($archivo === false) {
                throw new Exception("No se pudo abrir el archivo etapas.csv");
            }
            fgetcsv($archivo, 0, ";");

            // Paso 3: leer el resto de líneas e insertar cada etapa
            $contador = 0;
            while (($fila = fgetcsv($archivo, 0, ";")) !== false) {
                $etapa = (int) $fila[0];
                $fecha = $fila[1];
                $salida = $fila[2];
                $llegada = $fila[3];
                $kilometros = (float) str_replace(" km", "", $fila[4]);

                $sentencia->bind_param("isssd", $etapa, $fecha, $salida, $llegada, $kilometros);
                $sentencia->execute();
                $contador++;
            }

            return "Se han cargado $contador etapas desde etapas.csv.";
        } catch (Exception $e) {
            return "Error al cargar el archivo CSV: " . $e->getMessage();
        } finally {
            if ($archivo !== null && $archivo !== false) {
                fclose($archivo);
            }
            if ($sentencia !== null) {
                $sentencia->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Carga los equipos y sus corredores desde el archivo en formato JSON (lavuelta.json) */
    public function cargarJSON(): string
    {
        $conexion = null;
        $sentenciaEquipo = null;
        $sentenciaCorredor = null;
        try {
            // Paso 1: leer el JSON y convertirlo en arrays de PHP
            $texto = file_get_contents("../js/lavuelta.json");
            if ($texto === false) {
                throw new Exception("No se pudo leer el archivo lavuelta.json");
            }
            $datos = json_decode($texto, true);

            // Paso 2: preparar las dos sentencias de inserción
            $conexion = $this->conectarBaseDatos();
            $sentenciaEquipo = $conexion->prepare($this->leerScriptSQL("insertarEquipo.sql"));
            $sentenciaCorredor = $conexion->prepare($this->leerScriptSQL("insertarCorredor.sql"));

            // Paso 3: recorrer los equipos y, dentro de cada uno, sus corredores
            $idEquipo = 0;
            $numCorredores = 0;
            foreach ($datos["equipos"] as $equipo) {
                $idEquipo++;
                $codigoUci = $equipo["codigo_uci"];
                $nombreEquipo = $equipo["nombre"];
                $sentenciaEquipo->bind_param("iss", $idEquipo, $codigoUci, $nombreEquipo);
                $sentenciaEquipo->execute();

                foreach ($equipo["corredores"] as $corredor) {
                    $dorsal = (int) $corredor["dorsal"];
                    $nombreCorredor = $corredor["nombre"] . " " . $corredor["apellidos"];
                    $nacionalidad = $corredor["nacionalidad_codigo"];
                    $sentenciaCorredor->bind_param("issi", $dorsal, $nombreCorredor, $nacionalidad, $idEquipo);
                    $sentenciaCorredor->execute();
                    $numCorredores++;
                }
            }

            return "Se han cargado $idEquipo equipos y $numCorredores corredores desde lavuelta.json.";
        } catch (Exception $e) {
            return "Error al cargar el archivo JSON: " . $e->getMessage();
        } finally {
            if ($sentenciaEquipo !== null) {
                $sentenciaEquipo->close();
            }
            if ($sentenciaCorredor !== null) {
                $sentenciaCorredor->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Carga los abandonos de la carrera desde el archivo en formato XML (abandonos.xml) */
    public function cargarXML(): string
    {
        $conexion = null;
        $sentencia = null;
        try {
            // Paso 1: leer el XML
            $texto = file_get_contents("abandonos.xml");
            if ($texto === false) {
                throw new Exception("No se pudo leer el archivo abandonos.xml");
            }
            $xml = new SimpleXMLElement($texto);

            // Paso 2: preparar la sentencia de inserción
            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarAbandono.sql"));

            // Paso 3: recorrer cada <etapa> y, dentro, cada <abandono>
            $contador = 0;
            foreach ($xml->etapa as $etapa) {
                $numEtapa = (int) $etapa["numero"];
                foreach ($etapa->abandono as $abandono) {
                    $dorsal = (int) $abandono["dorsal"];
                    $motivo = (string) $abandono;
                    $sentencia->bind_param("iis", $dorsal, $numEtapa, $motivo);
                    $sentencia->execute();
                    $contador++;
                }
            }

            return "Se han cargado $contador abandonos desde abandonos.xml.";
        } catch (Exception $e) {
            return "Error al cargar el archivo XML: " . $e->getMessage();
        } finally {
            if ($sentencia !== null) {
                $sentencia->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Llama al scraper para obtener los corredores clasificados en una etapa concreta */
    /* Para la etapa 21 los datos se leen de etapa21.csv */
    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {
            // La etapa 21 se lee del archivo etapa21.csv
            $corredores = [];
            $archivo = null;
            try {
                $archivo = fopen("etapa21.csv", "r");
                if ($archivo === false) {
                    throw new Exception("No se pudo abrir el archivo etapa21.csv");
                }
                fgetcsv($archivo, 0, ";");
                while (($fila = fgetcsv($archivo, 0, ";")) !== false) {
                    $corredores[] = new Corredor($fila[0], $fila[1], $fila[2], $fila[3], $fila[4], $fila[5], $fila[6], $fila[7]);
                }
            } catch (Exception $e) {
                throw new Exception("Error al leer etapa21.csv: " . $e->getMessage());
            } finally {
                if ($archivo !== null && $archivo !== false) {
                    fclose($archivo);
                }
            }
            return $corredores;
        }

        // Etapas 1 a 20: se descargan de la web oficial con el scraper
        $scraper = new ScraperVuelta($this->urlBaseEtapa . $numEtapa);
        return $scraper->procesar();
    }

    /* Vacía las clasificaciones previas y carga desde la etapa 1 hasta la etapa indicada */
    public function obtenerClasificacionEtapas(int $etapa): string
    {
        $conexion = null;
        $sentencia = null;
        try {
            // Paso 1: dar más tiempo a PHP, porque descargar varias páginas tarda
            set_time_limit(300);

            // Paso 2: conectar y vaciar las clasificaciones que hubiera antes
            $conexion = $this->conectarBaseDatos();
            $conexion->query($this->leerScriptSQL("vaciarClasificacionEtapa.sql"));

            // Paso 3: preparar la sentencia de inserción
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarClasificacionEtapa.sql"));

            // Paso 4: para cada etapa de la 1 a la indicada, insertar a todos sus corredores
            $total = 0;
            for ($numEtapa = 1; $numEtapa <= $etapa; $numEtapa++) {
                $corredores = $this->descargarDatosEtapa($numEtapa);

                foreach ($corredores as $corredor) {
                    $dorsal = (int) $corredor->dorsal;
                    if ($dorsal === 0) {
                        continue; // etapa sin datos publicados
                    }
                    $posicion = (int) $corredor->puesto;
                    $tiempo = $this->tiempoEnSegundos($corredor->tiempo);
                    $bonificacion = $this->tiempoEnSegundos($corredor->bonificacion);
                    $penalizacion = $this->tiempoEnSegundos($corredor->penalizacion);

                    $sentencia->bind_param("iiiiii", $numEtapa, $dorsal, $posicion, $tiempo, $bonificacion, $penalizacion);
                    $sentencia->execute();
                    $total++;
                }
            }

            return "Clasificaciones cargadas de la etapa 1 a la etapa $etapa ($total registros).";
        } catch (Exception $e) {
            return "Error al obtener las clasificaciones: " . $e->getMessage();
        } finally {
            if ($sentencia !== null) {
                $sentencia->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }
    
    /* Abre una única conexión, detecta cuál es la última etapa y devuelve todos los datos de las clasificaciones */
    public function obtenerDatosClasificaciones(): array
    {
        $conexion = null;
        try {
            // Paso 1: conectar y averiguar la última etapa con clasificaciones cargadas
            $conexion = $this->conectarBaseDatos();
            $resultado = $conexion->query($this->leerScriptSQL("consultarUltimaEtapa.sql"));
            $fila = $resultado->fetch_assoc();
            $etapa = (int) $fila["ultima"];

            // Paso 2: si no hay nada cargado, devolver los datos vacíos
            if ($etapa === 0) {
                return [
                    'etapaActual' => 0,
                    'infoEtapa'   => '',
                    'etapa'       => [],
                    'general'     => [],
                    'equipos'     => []
                ];
            }

            // Paso 3: reunir todas las clasificaciones en un único array
            return [
                'etapaActual' => $etapa,
                'infoEtapa'   => $this->obtenerInfoEtapa($conexion, $etapa),
                'etapa'       => $this->obtenerClasificacionEtapaIndividual($conexion, $etapa),
                'general'     => $this->obtenerClasificacionGeneral($conexion, $etapa),
                'equipos'     => $this->obtenerClasificacionEquipos($conexion, $etapa)
            ];
        } catch (Exception $e) {
            throw new Exception("Error al consultar las clasificaciones: " . $e->getMessage());
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Devuelve el texto ("Salida > Llegada – dd/mm/aaaa") de una etapa concreta */
    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarInfoEtapa.sql"));
        $sentencia->bind_param("i", $etapa);
        $sentencia->execute();
        $fila = $sentencia->get_result()->fetch_assoc();
        $sentencia->close();

        if ($fila === null) {
            return "";
        }

        $fecha = date("d/m/Y", strtotime($fila["fecha"]));
        return $fila["salida"] . " > " . $fila["llegada"] . " – " . $fecha;
    }

    /* Clasificación individual de una etapa concreta */
    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEtapa.sql"));
        $sentencia->bind_param("i", $etapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();

        $clasificacion = [];
        while ($fila = $resultado->fetch_assoc()) {
            $clasificacion[] = [
                'posicion'     => $fila["posicion"],
                'dorsal'       => $fila["dorsal"],
                'ciclista'     => $fila["ciclista"],
                'nacionalidad' => $fila["nacionalidad"],
                'equipo'       => $fila["equipo"],
                'tiempo'       => $fila["tiempo"]
            ];
        }
        $sentencia->close();
        return $clasificacion;
    }

    /* Clasificación general individual acumulada hasta $hastaEtapa */
    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionGeneral.sql"));
        $sentencia->bind_param("ii", $hastaEtapa, $hastaEtapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();

        $clasificacion = [];
        $posicion = 0;
        while ($fila = $resultado->fetch_assoc()) {
            $posicion++;
            $clasificacion[] = [
                'posicion'     => $posicion,
                'dorsal'       => $fila["dorsal"],
                'ciclista'     => $fila["ciclista"],
                'nacionalidad' => $fila["nacionalidad"],
                'equipo'       => $fila["equipo"],
                'tiempo'       => $fila["tiempo_total"]
            ];
        }
        $sentencia->close();
        return $clasificacion;
    }

    /* Clasificación general por equipos hasta $hastaEtapa (suma de los 3 mejores tiempos por etapa) */
    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEquipos.sql"));
        $sentencia->bind_param("i", $hastaEtapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();

        // Paso 1: sumar, para cada equipo, los 3 mejores tiempos de cada etapa
        $totales = [];        // id_equipo => segundos acumulados
        $nombres = [];        // id_equipo => nombre del equipo
        $codigos = [];        // id_equipo => código UCI
        $contadores = [];     // "etapa-id_equipo" => corredores ya sumados en esa etapa

        while ($fila = $resultado->fetch_assoc()) {
            $id = $fila["id_equipo"];
            $clave = $fila["etapa"] . "-" . $id;

            if (!isset($totales[$id])) {
                $totales[$id] = 0;
                $nombres[$id] = $fila["equipo"];
                $codigos[$id] = $fila["codigo_uci"];
            }
            if (!isset($contadores[$clave])) {
                $contadores[$clave] = 0;
            }

            if ($contadores[$clave] < 3) {
                $totales[$id] += $fila["tiempo_segundos"];
                $contadores[$clave]++;
            }
        }
        $sentencia->close();

        // Paso 2: ordenar de menor a mayor tiempo
        asort($totales);

        // Paso 3: construir la clasificación con el tiempo en formato horas:minutos:segundos
        $clasificacion = [];
        $posicion = 0;
        foreach ($totales as $id => $segundos) {
            $posicion++;
            $horas = intdiv($segundos, 3600);
            $minutos = intdiv($segundos % 3600, 60);
            $resto = $segundos % 60;
            $clasificacion[] = [
                'posicion'   => $posicion,
                'codigo_uci' => $codigos[$id],
                'equipo'     => $nombres[$id],
                'tiempo'     => sprintf("%d:%02d:%02d", $horas, $minutos, $resto)
            ];
        }
        return $clasificacion;
    }


    /* Convierte cadenas de tiempo ("04h 58' 01''", "B : 10''") a segundos enteros */
    private function tiempoEnSegundos(string $tiempo): int
    {
        $limpio = trim(str_replace(['B :', 'P :', '+', 'h', "''", "'"], ' ', $tiempo));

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
