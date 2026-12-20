"use strict";

class Carrusel {

    constructor(busqueda) {
        this.busqueda = busqueda;
        this.actual = 0;
        this.maximo = 4;
        this.fotografias = [];
    }

    getFotografias() {
        $.ajax({
            dataType: "json",
            url: "https://api.flickr.com/services/feeds/photos_public.gne?jsoncallback=?",
            method: "GET",
            data: {
                tags: this.busqueda,
                tagmode: "any",
                format: "json"
            },
            success: function (datos) {
                this.procesarJSONFotografias(datos);
                this.mostrarFotografias();
            }.bind(this)
        });
    }

    procesarJSONFotografias(datos) {
        for (let i = 0; i <= this.maximo; i++) {
            const foto = datos.items[i];
            let titulo = foto.title;
            if (titulo === "") {
                titulo = "Fotografía de La Vuelta 2026";
            }
            this.fotografias.push({
                url: foto.media.m.replace("_m.", "_z."),
                titulo: titulo
            });
        }
    }

    mostrarFotografias() {
        const foto = this.fotografias[this.actual];
        $("main > h2").after("<article><h2>Instantáneas de LaVuelta</h2><img src='" + foto.url + "' alt='' /></article>");
        $("article h2 + img").attr("alt", foto.titulo);
        setInterval(this.cambiarFotografia.bind(this), 3000);
    }

    cambiarFotografia() {
        this.actual++;
        if (this.actual > this.maximo) {
            this.actual = 0;
        }
        const foto = this.fotografias[this.actual];
        $("article h2 + img").attr("src", foto.url);
        $("article h2 + img").attr("alt", foto.titulo);
    }
}