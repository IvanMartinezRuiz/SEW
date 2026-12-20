/* ciudad.js - Clase Ciudad para el proyecto LaVuelta2026 */
/* Ivan Martinez Ruiz - UO308392 */

"use strict";

class Ciudad {

    constructor(nombre, pais, gentilicio) {
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;
    }

    rellenarAtributos() {
        this.poblacion = 21659;
        this.latitud = 39.616667;
        this.longitud = -0.301111;
    }

    getCiudad() {
        return this.nombre;
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return "<ul>" +
            "<li>Gentilicio: " + this.gentilicio + "</li>" +
            "<li>Población: " + this.poblacion.toLocaleString("es-ES") + " habitantes</li>" +
            "</ul>";
    }

    escribeCoordenadas() {
        const parrafo = document.createElement("p");
        parrafo.textContent = "Coordenadas del centro de la ciudad: latitud " +
            this.latitud + " grados, longitud " + this.longitud + " grados";
        document.querySelector("main section").appendChild(parrafo);
    }

    getMeteorologia() {
        $.ajax({
            dataType: "xml",
            url: "https://api.openweathermap.org/data/2.5/weather",
            method: "GET",
            data: {
                lat: this.latitud,
                lon: this.longitud,
                mode: "xml",
                units: "metric",
                lang: "es",
                appid: "54e2713952dfcac73f6d07e5b2cb14a1"
            },
            success: function (datos) {
                this.procesarXML(datos);
                this.mostrarMeteorologia();
            }.bind(this)
        });
    }

    procesarXML(datos) {
        this.temperatura = $(datos).find("temperature").attr("value");
        this.sensacion = $(datos).find("feels_like").attr("value");
        this.humedad = $(datos).find("humidity").attr("value");
        this.presion = $(datos).find("pressure").attr("value");
        this.velocidadViento = $(datos).find("speed").attr("value");
        this.direccionViento = $(datos).find("direction").attr("code");
        this.salidaSol = $(datos).find("sun").attr("rise");
        this.puestaSol = $(datos).find("sun").attr("set");
        this.icono = $(datos).find("weather").attr("icon");
        this.descripcion = $(datos).find("weather").attr("value");
    }

    mostrarMeteorologia() {
        const hoy = new Date().toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
        const salida = new Date(this.salidaSol + "Z").toLocaleTimeString("es-ES");
        const puesta = new Date(this.puestaSol + "Z").toLocaleTimeString("es-ES");

        let html = "<section>";
        html += "<h3>El tiempo meteorológico hoy (" + hoy + ")</h3>";
        html += "<img src='https://openweathermap.org/img/wn/" + this.icono + "@2x.png' alt='" + this.descripcion + "' width='100' height='100' />";
        html += "<ul>";
        html += "<li>Temperatura: " + this.temperatura + " °C</li>";
        html += "<li>Sensación térmica: " + this.sensacion + " °C</li>";
        html += "<li>Humedad: " + this.humedad + " %</li>";
        html += "<li>Presión atmosférica: " + this.presion + " hPa</li>";
        html += "<li>Velocidad del viento: " + this.velocidadViento + " m/s</li>";
        html += "<li>Dirección del viento: " + this.direccionViento + "</li>";
        html += "<li>Salida del sol: " + salida + "</li>";
        html += "<li>Puesta del sol: " + puesta + "</li>";
        html += "</ul>";
        html += "</section>";

        $("main").append(html);
    }
}

const ciudad = new Ciudad("Puçol", "España", "puzolense");
ciudad.rellenarAtributos();

const seccion = document.createElement("section");
const titulo = document.createElement("h3");
titulo.textContent = ciudad.getCiudad() + " (" + ciudad.getPais() + ")";
seccion.appendChild(titulo);
seccion.insertAdjacentHTML("beforeend", ciudad.getInformacionSecundaria());

document.querySelector("main > h2").insertAdjacentElement("afterend", seccion);

ciudad.escribeCoordenadas();
ciudad.getMeteorologia();