/* equipo.js - Clases Ciclista y Equipo para el proyecto LaVuelta2026 */
/* Ivan Martinez Ruiz - UO308392 */

"use strict";

class Ciclista {

    constructor(dorsal, nombre, apellidos, fechaNacimiento, nacionalidad, nacionalidadCodigo) {
        this.dorsal = dorsal;
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.fechaNacimiento = fechaNacimiento;
        this.nacionalidad = nacionalidad;
        this.nacionalidadCodigo = nacionalidadCodigo;
    }

    getNombreCompleto() {
        return this.nombre + " - " + this.apellidos;
    }

    getDorsal() {
        return this.dorsal;
    }

    getInformacionAdicional() {
        return this.fechaNacimiento + ", " + this.nacionalidad;
    }
}

class Equipo {

    constructor(nombre, codigoUCI, pais) {
        this.nombre = nombre;
        this.codigoUCI = codigoUCI;
        this.pais = pais;
        this.alineacion = [];
    }

    rellenarAtributos() {
        this.director = "Marco Marcato";
        this.categoria = "UCI WorldTeam";
        this.paginaWeb = "https://www.lavuelta.es/es/equipo/UEX/uae-team-emirates-xrg";
    }

    datosBasicos() {
        return this.nombre + " (" + this.codigoUCI + ")";
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return "<ul>" +
            "<li>Director: " + this.director + "</li>" +
            "<li>Categoría: " + this.categoria + "</li>" +
            "</ul>";
    }

    getPaginaWeb() {
        const parrafo = document.createElement("p");
        parrafo.textContent = "Ficha del equipo en la web oficial de La Vuelta: ";
        const enlace = document.createElement("a");
        enlace.href = this.paginaWeb;
        enlace.textContent = this.paginaWeb;
        parrafo.appendChild(enlace);
        document.querySelector("main section").appendChild(parrafo);
    }

    async leerEquipo() {
        const respuesta = await fetch("js/lavuelta.json");
        const datos = await respuesta.json();
        const miEquipo = datos.equipos.find(function (e) {
            return e.codigo_uci === this.codigoUCI;
        }, this);
        this.alinearCiclistas(miEquipo.corredores);
    }

    alinearCiclistas(corredores) {
        corredores.forEach(function (c) {
            const ciclista = new Ciclista(c.dorsal, c.nombre, c.apellidos,
                c.fecha_nacimiento, c.nacionalidad, c.nacionalidad_codigo);
            this.alineacion.push(ciclista);
        }, this);
    }

    mostrarAlineacion() {
        const seccion = document.querySelector("main > section:last-of-type");

        this.alineacion.sort(function (a, b) {
            return a.getDorsal() - b.getDorsal();
        });

        this.alineacion.forEach(function (ciclista) {
            const articulo = document.createElement("article");

            const titulo = document.createElement("h4");
            titulo.textContent = ciclista.getNombreCompleto();

            const imagen = document.createElement("img");
            imagen.src = "multimedia/ciclista-generico.png";
            imagen.width = 128;
            imagen.height = 128;
            imagen.alt = "Icono de ciclista genérico";

            const dorsal = document.createElement("p");
            dorsal.textContent = "Dorsal: " + ciclista.getDorsal();

            const info = document.createElement("p");
            info.textContent = ciclista.getInformacionAdicional();

            articulo.appendChild(titulo);
            articulo.appendChild(imagen);
            articulo.appendChild(dorsal);
            articulo.appendChild(info);

            seccion.appendChild(articulo);
        });
    }
}

const equipo = new Equipo("UAE Team Emirates XRG", "UAD", "Emiratos Árabes Unidos");
equipo.rellenarAtributos();

const seccion = document.createElement("section");
const titulo = document.createElement("h3");
titulo.textContent = equipo.datosBasicos() + " - " + equipo.getPais();
seccion.appendChild(titulo);
seccion.insertAdjacentHTML("beforeend", equipo.getInformacionSecundaria());

document.querySelector("main > h2").insertAdjacentElement("afterend", seccion);

equipo.getPaginaWeb();
equipo.leerEquipo().then(function () {
    equipo.mostrarAlineacion();
});