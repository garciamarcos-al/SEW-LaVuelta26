class Menu {
    boton;
    menu;

    constructor() {
        this.boton = document.querySelector("header > button");
        this.menu = document.querySelector("header > nav");

        this.boton.addEventListener("click", () => this.desplegar());
    }

    desplegar() {
        this.menu.classList.toggle("abierto");

        const abierto = this.menu.classList.contains("abierto");
        this.boton.textContent = abierto ? "x" : "☰";
        this.boton.setAttribute("aria-expanded", abierto);
    }
}

const menu = new Menu();
