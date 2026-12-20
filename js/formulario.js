"use strict";

class Formulario {

    constructor() {
        this.puntuacion = 0;
        this.resultado = null;
        const boton = document.querySelector("main form button[type='submit']");
        boton.addEventListener("click", this.analizar.bind(this));
    }

    analizar(event) {
        event.preventDefault();
        const formulario = event.target.closest("form");
        this.puntuacion = 0;

        const numero = formulario.querySelector("[name='numero-etapa']").value;
        if (numero === "8") {
            this.puntuacion++;
        }

        const fecha = formulario.querySelector("[name='fecha']").value;
        if (fecha === "2026-08-29") {
            this.puntuacion++;
        }

        const salida = formulario.querySelector("[name='salida']").value;
        if (salida === "Puçol") {
            this.puntuacion++;
        }

        const llegada = formulario.querySelector("[name='llegada']").value;
        if (llegada === "Xeraco") {
            this.puntuacion++;
        }

        const tipo = formulario.querySelector("[name='tipo-etapa']:checked");
        if (tipo !== null && tipo.value === "Llana") {
            this.puntuacion++;
        }

        const hitosMarcados = formulario.querySelectorAll("[name='hitos']:checked");
        const hitos = [];
        hitosMarcados.forEach(function (h) {
            hitos.push(h.value);
        });
        if (hitos.length === 2 && hitos.includes("Puerto de montaña") && hitos.includes("Sprint bonificado")) {
            this.puntuacion++;
        }

        const longitud = formulario.querySelector("[name='longitud']").value;
        if (Number(longitud) === 171) {
            this.puntuacion++;
        }

        const desnivel = formulario.querySelector("[name='desnivel']").value;
        if (Number(desnivel) === 1281) {
            this.puntuacion++;
        }

        this.dureza = formulario.querySelector("[name='dureza']").value;
        this.descripcion = formulario.querySelector("[name='descripcion']").value;
        this.usuario = formulario.querySelector("[name='nombre']").value;

        this.calificar(formulario);
    }

    calificar(formulario) {
        if (this.resultado !== null) {
            this.resultado.remove();
        }
        this.resultado = document.createElement("p");
        this.resultado.textContent = this.usuario + " has obtenido " + this.puntuacion +
            " puntos, la dureza que has asignado a la etapa es " + this.dureza +
            " y tu descripción " + this.descripcion;
        formulario.insertAdjacentElement("afterend", this.resultado);
    }
}

const formulario = new Formulario();