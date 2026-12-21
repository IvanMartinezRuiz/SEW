"use strict";

class CargadorKML {

    constructor() {
        this.ruta_kml = "xml/etapa.kml";
        this.xml = null;
        this.puntos_kml = [];
        this.salida = null;
    }

    async leerArchivoKML() {
        const respuesta = await fetch(this.ruta_kml);
        const texto = await respuesta.text();
        this.xml = $.parseXML(texto);
        this.procesarArchivoKML();
        this.insertarCapaKML();
    }

    procesarArchivoKML() {
        // El punto de salida (el primer <Point> del KML)
        const textoSalida = $(this.xml).find("Point coordinates").first().text().trim();
        const datosSalida = textoSalida.split(",");
        this.salida = [Number(datosSalida[1]), Number(datosSalida[0])];

        // Todos los puntos de la ruta (dentro de <LineString>)
        const textoRuta = $(this.xml).find("LineString coordinates").text().trim();
        const puntos = textoRuta.split(" ");
        for (let i = 0; i < puntos.length; i++) {
            const datosPunto = puntos[i].split(",");
            this.puntos_kml.push([Number(datosPunto[1]), Number(datosPunto[0])]);
        }
    }

    insertarCapaKML() {
        // Añadir el título y el hueco (div) donde irá el mapa
        $("main").append("<h3>Mapa dinámico</h3><div></div>");

        // Crear el mapa dentro del div, centrado en la salida
        const mapa = L.map(document.querySelector("main > div")).setView(this.salida, 9);

        // Poner el fondo del mapa (calles, pueblos...) de OpenStreetMap
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: "&copy; <a href='https://www.openstreetmap.org/copyright'>OpenStreetMap</a>"
        }).addTo(mapa);

        // Marcador en el punto de salida
        L.marker(this.salida).addTo(mapa);

        // Línea del recorrido uniendo todos los puntos
        L.polyline(this.puntos_kml, { color: "red" }).addTo(mapa);
    }
}

class Etapa {

    constructor() {
        this.xml = null;
        const selector = document.querySelector("input[type='file']");
        selector.addEventListener("change", this.cargarArchivo.bind(this));
        const boton = document.querySelector("main > button");
        boton.addEventListener("click", this.cargarXMLProyecto.bind(this));
    }

    cargarArchivo(event) {
        // Coger el archivo que ha elegido el usuario
        const archivo = event.target.files[0];

        // Crear un lector y decirle qué hacer cuando termine de leer
        const lector = new FileReader();
        lector.onload = function () {
            this.xml = $.parseXML(lector.result);
            this.procesarXML();
        }.bind(this);

        // Empezar a leer el archivo como texto
        lector.readAsText(archivo);
    }

    async cargarXMLProyecto() {
        // Lee el XML de la etapa que viene con el proyecto, sin que el usuario tenga que buscarlo
        const respuesta = await fetch("xml/etapaEsquema.xml");
        const texto = await respuesta.text();
        this.xml = $.parseXML(texto);
        this.procesarXML();
    }

    procesarXML() {
        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();
        const cargador = new CargadorKML();
        cargador.leerArchivoKML();
        this.limpiarSelector();
    }

    actualizarTitulo() {
        // Sacar los datos del XML
        const numero = $(this.xml).find("numero").text();
        const salida = $(this.xml).find("salida").text();
        const llegada = $(this.xml).find("llegada").text();
        const fechaXML = $(this.xml).find("fecha").text();

        // Poner la fecha en formato español
        const fecha = new Date(fechaXML).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });

        // Cambiar el texto del <h2>
        $("main > h2").text("Etapa " + numero + ": " + salida + " a " + llegada + " (" + fecha + ")");
    }

    generarInformacionGeneral() {
        // Sacar los datos generales del XML
        const longitud = $(this.xml).find("longitud").text();
        const desnivel = $(this.xml).find("desnivel").text();
        const tiempo = $(this.xml).find("tiempo_ganador").text();
        const latitudSalida = $(this.xml).find("coordenadas_salida latitud_geo").text();
        const longitudSalida = $(this.xml).find("coordenadas_salida longitud_geo").text();
        const latitudMeta = $(this.xml).find("coordenadas_meta latitud_geo").text();
        const longitudMeta = $(this.xml).find("coordenadas_meta longitud_geo").text();

        // Poner el tiempo en un formato más legible (PT3H47M06S sería 3h 47min 06s)
        const tiempoLegible = tiempo.replace("PT", "").replace("H", "h ").replace("M", "min ").replace("S", "s");

        // Construir la sección con la lista de datos
        let html = "<section>";
        html += "<h3>Datos</h3>";
        html += "<ul>";
        html += "<li>Longitud: " + longitud + " km</li>";
        html += "<li>Desnivel positivo acumulado: " + desnivel + " m</li>";
        html += "<li>Tiempo del ganador: " + tiempoLegible + "</li>";
        html += "<li>Coordenadas de la salida: latitud " + latitudSalida + ", longitud " + longitudSalida + "</li>";
        html += "<li>Coordenadas de la meta: latitud " + latitudMeta + ", longitud " + longitudMeta + "</li>";
        html += "</ul>";

        // Añadir las referencias, una por cada <referencia> del XML
        html += "<h4>Referencias</h4>";
        html += "<ul>";
        const referencias = $(this.xml).find("referencia");
        for (let i = 0; i < referencias.length; i++) {
            const enlace = $(referencias[i]).text();
            html += "<li><a href='" + enlace + "' target='_blank'>" + enlace + "</a></li>";
        }
        html += "</ul>";

        // Cerrar la sección y añadirla al <main>
        html += "</section>";
        $("main").append(html);
    }

        formatearTiempo(tiempo) {
        return tiempo.replace("PT", "").replace("H", "h ").replace("M", "min ").replace("S", "s");
    }

    generarClasificaciones() {
        // Empezar la sección
        let html = "<section>";
        html += "<h3>Clasificaciones</h3>";

        // Clasificación de la etapa
        html += "<h4>Clasificación de la etapa</h4>";
        html += "<ol>";
        const etapa = $(this.xml).find("ciclista_etapa");
        for (let i = 0; i < etapa.length; i++) {
            const ciclista = $(etapa[i]);
            html += "<li>" + ciclista.find("nombre_ciclista").text() + " (" + ciclista.find("equipo").text() + "): " + this.formatearTiempo(ciclista.find("tiempo").text()) + "</li>";
        }
        html += "</ol>";

        // Clasificación general
        html += "<h4>Clasificación general</h4>";
        html += "<ol>";
        const general = $(this.xml).find("ciclista_general");
        for (let i = 0; i < general.length; i++) {
            const ciclista = $(general[i]);
            html += "<li>" + ciclista.find("nombre_ciclista").text() + " (" + ciclista.find("equipo").text() + "): " + this.formatearTiempo(ciclista.find("tiempo").text()) + "</li>";
        }
        html += "</ol>";

        // Clasificación general por equipos
        html += "<h4>Clasificación general por equipos</h4>";
        html += "<ol>";
        const equipos = $(this.xml).find("equipo_clasificacion");
        for (let i = 0; i < equipos.length; i++) {
            const equipo = $(equipos[i]);
            html += "<li>" + equipo.find("nombre_equipo").text() + ": " + this.formatearTiempo(equipo.find("tiempo").text()) + "</li>";
        }
        html += "</ol>";

        // Cerrar la sección y añadirla al <main>
        html += "</section>";
        $("main").append(html);
    }

    generarMultimedia() {
        // Empezar la sección
        let html = "<section>";
        html += "<h3>Multimedia</h3>";

        // Paso 2: una imagen por cada <fotografia>
        const fotografias = $(this.xml).find("fotografia");
        for (let i = 0; i < fotografias.length; i++) {
            const ruta = $(fotografias[i]).text();
            html += "<img src='" + ruta + "' alt='Fotografía " + (i + 1) + " de la etapa Puçol a Xeraco' width='640' height='427' />";
        }

        // Un vídeo por cada <video>
        const videos = $(this.xml).find("video");
        for (let i = 0; i < videos.length; i++) {
            const ruta = $(videos[i]).text();
            html += "<video src='" + ruta + "' controls width='640' height='360'></video>";
        }

        // Un audio por cada <podcast>
        const podcasts = $(this.xml).find("podcast");
        for (let i = 0; i < podcasts.length; i++) {
            const ruta = $(podcasts[i]).text();
            html += "<audio src='" + ruta + "' controls></audio>";
        }

        // Cerrar la sección y añadirla al <main>
        html += "</section>";
        $("main").append(html);
    }

    generarAltimetria() {
        let html = "<section>";
        html += "<h3>Altimetría</h3>";
        html += "<img src='xml/altimetria.svg' alt='Gráfico de altimetría de la etapa Puçol a Xeraco' width='640' height='320' />";
        html += "</section>";
        $("main").append(html);
    }

    limpiarSelector() {
        $("label[for='archivoXML']").remove();
        $("#archivoXML").remove();
        $("main > button").remove();
    }
}

const etapa = new Etapa();
