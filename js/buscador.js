class Buscador {
    constructor() {
        var img = document.querySelector("search img");
        img.addEventListener("click", this.buscar.bind(this));
        var input = document.querySelector("search input");
        input.addEventListener("keypress",(e) => {
            if(e.key === "Enter") { // Keycode is deprecated
                this.buscar();
            }
        });
    }


    buscar() {
        this.limpiar_busqueda();

        const resultados = [];
        const textoBusqueda = document.querySelector("search input").value;

        if (textoBusqueda.length === 0) {
            return;
        }

        const textoLiteral = textoBusqueda.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const expresion = new RegExp(textoLiteral, "gi");
        const recorrido = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let nodo = recorrido.nextNode();

        while (nodo) {
            expresion.lastIndex = 0;
            if (expresion.test(nodo.textContent)) {
                resultados.push(nodo);
            }
            nodo = recorrido.nextNode();
        }

        resultados.forEach((nodoTexto) => {
            const textoResaltado = nodoTexto.textContent.replaceAll(expresion, "<mark>$&</mark>");
            nodoTexto.parentElement.innerHTML = textoResaltado;
        });
    }

    limpiar_busqueda() {
        const marcas = document.querySelectorAll("mark");
        marcas.forEach((marca) => {
            marca.replaceWith(document.createTextNode(marca.textContent));
        });
        document.body.normalize();
    }
}

const buscador = new Buscador();
