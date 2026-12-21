class Formulario {

    dureza;
    descripcion;
    nombre;
    puntuacion;

    constructor() {
        this.puntuacion = 0;
        document.querySelector("main form").addEventListener("submit", this.analizar.bind(this));
    }

    analizar(evento) {
        evento.preventDefault();
        this.puntuacion = 0;
        const form = evento.target;
        this.dureza = form.querySelector('input[name="dificultad"]').value;
        this.descripcion = form.querySelector('textarea[name="descripcion"]').value;
        this.nombre = form.querySelector('input[name="estudiante"]').value;

        if(form.querySelector('input[name="etapa"]').value === "13") {
            this.puntuacion += 1;
        }
        if(form.querySelector('input[name="fecha-etapa"]').value === "2026-09-04") {
            this.puntuacion += 1;
        }
        if(form.querySelector('select[name="salida"]').value === "almunecar") {
            this.puntuacion += 1;
        }
        if(form.querySelector('select[name="llegada"]').value === "loja") {
            this.puntuacion += 1;
        }

        if(form.querySelector('input[name="tipo_etapa"]:checked')?.value === "media_montana") {
            this.puntuacion += 1;
        }

        const hitos = Array.from(form.querySelectorAll('input[name="hitos"]:checked'), (hito) => hito.value);
        if(hitos.includes("puerto_montana") && hitos.includes("sprint_intermedio") && !hitos.includes("sin_hitos")) {
            this.puntuacion += 1;
        }
        if(form.querySelector('input[name="longitud"]').value === "192.8") {
            this.puntuacion += 1;
        }
        if(form.querySelector('input[name="desnivel"]').value === "3410") {
            this.puntuacion += 1;
        }
        this.calificar();
    }

    calificar() {
        document.querySelector("main > p:last-of-type")?.remove();
        const resultado = document.createElement("p");
        resultado.textContent = this.nombre + " has obtenido " + this.puntuacion + " puntos,"
        + " la dureza que has asignado es " + this.dureza + " y tu descripción: " + this.descripcion;
        document.querySelector("main form").insertAdjacentElement("afterend", resultado);
    }
}

const formulario = new Formulario();
