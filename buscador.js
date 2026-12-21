"use strict";

class Buscador {

    constructor() {
        const lupa = document.querySelector("search label img");
        const entrada = document.querySelector("search input");
        lupa.addEventListener("click", this.buscar.bind(this));
        entrada.addEventListener("keypress", function (event) {
            if (event.key === "Enter") {
                this.buscar();
            }
        }.bind(this));
    }

    buscar() {
        this.limpiar_busqueda();
        const resultados = [];
        const texto = document.querySelector("search input").value;

        if (texto !== "") {
            const expresion = new RegExp(texto, "gi");
            const recorrido = document.createTreeWalker(document.querySelector("body"), NodeFilter.SHOW_TEXT);
            let nodo = recorrido.nextNode();

            while (nodo !== null) {
                expresion.lastIndex = 0;
                if (expresion.test(nodo.textContent)) {
                    resultados.push(nodo);
                }
                nodo = recorrido.nextNode();
            }

            resultados.forEach(function (nodo) {
                const partes = nodo.textContent.split(new RegExp(`(${texto})`, 'gi'));
                nodo.replaceWith(...partes.map((parte, indice) => {
                    if (indice % 2 === 0) return document.createTextNode(parte);
                    const marca = document.createElement('mark');
                    marca.textContent = parte;
                    return marca;
                }));
            });
        
            // Llevar al usuario hasta el primer resultado encontrado
            const primerResultado = document.querySelector("mark");
            if (primerResultado !== null) {
                primerResultado.scrollIntoView({ block: "center" });
            }
        }
    }

    limpiar_busqueda() {
        const marcas = document.querySelectorAll("mark");
        marcas.forEach(function (marca) {
            marca.replaceWith(document.createTextNode(marca.textContent));
        });
        document.querySelector("body").normalize();
    }
}

const buscador = new Buscador();