"use strict";

class Noticias {

    constructor(busqueda) {
        this.busqueda = busqueda;
        this.url = "https://api.thenewsapi.com/v1/news/all?api_token=2VIN4aCkuKllUauHX43KFFISERksAdB7Rigy8UtT&language=es&published_after=2026-08-01&search=";
        this.noticias = [];
    }

    async buscar() {
        const respuesta = await fetch(this.url + this.busqueda);
        const datos = await respuesta.json();
        this.procesarInformacion(datos);
        this.mostrarNoticias();
    }

    procesarInformacion(datos) {
        datos.data.forEach(function (noticia) {
            this.noticias.push({
                titular: noticia.title,
                entradilla: noticia.description,
                enlace: noticia.url,
                fuente: noticia.source
            });
        }, this);
    }

    mostrarNoticias() {
        let html = "<section>";
        html += "<h2>Noticias</h2>";

        this.noticias.forEach(function (noticia) {
            html += "<article>";
            html += "<h3>" + noticia.titular + "</h3>";
            html += "<p>" + noticia.entradilla + "</p>";
            html += "<p>Fuente: <a href='" + noticia.enlace + "'>" + noticia.fuente + "</a></p>";
            html += "</article>";
        });

        html += "</section>";
        $("main").append(html);
    }
}

const noticias = new Noticias("vuelta+españa+UAE");
noticias.buscar();