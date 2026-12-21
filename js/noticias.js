const THE_NEWS_API_TOKEN = "jAfWyer9rMsTPhMrA1awaBq4BhhDhuBbZql9ds3P";

class Noticias {
    constructor() {
        this.busqueda = '"La Vuelta 2026" | lavuelta2026 | "EF Education EasyPost"';
        this.url = "https://api.thenewsapi.com/v1/news/all";
    }

    buscar() {

        const parametros = new URLSearchParams({
            api_token: THE_NEWS_API_TOKEN,
            search: this.busqueda,
            language: "es",
            limit: "5"
        });

        fetch(this.url + "?" + parametros.toString())
            .then((respuesta) => {
                if (!respuesta.ok) {
                    throw new Error("La solicitud de noticias no se pudo completar.");
                }
                return respuesta.json();
            })
            .then((datos) => this.mostrarNoticias(this.procesarInformacion(datos)))
            .catch(() => this.mostrarAviso("No se pudieron cargar las noticias de TheNewsAPI."));
    }

    procesarInformacion(datos) {
        if (!Array.isArray(datos.data)) {
            return [];
        }

        return datos.data.map((noticia) => ({
            titular: noticia.title,
            entradilla: noticia.description,
            enlace: noticia.url,
            fuente: noticia.source
        }));
    }

    mostrarNoticias(noticias) {
        const seccion = document.createElement("section");
        const titulo = document.createElement("h3");
        titulo.textContent = "Noticias";
        seccion.appendChild(titulo);

        if (noticias.length === 0) {
            const aviso = document.createElement("p");
            aviso.textContent = "No se encontraron noticias para esta búsqueda.";
            seccion.appendChild(aviso);
        }

        noticias.forEach((noticia) => {
            const articulo = document.createElement("article");
            const titular = document.createElement("h4");
            titular.textContent = noticia.titular || "Noticia sin titular";
            articulo.appendChild(titular);

            const entradilla = document.createElement("p");
            entradilla.textContent = noticia.entradilla || "No hay entradilla disponible.";
            articulo.appendChild(entradilla);

            if (noticia.enlace) {
                const enlace = document.createElement("a");
                enlace.href = noticia.enlace;
                enlace.target = "_blank";
                enlace.rel = "noopener noreferrer";
                enlace.textContent = noticia.fuente
                    ? "Leer la noticia en " + noticia.fuente
                    : "Leer la noticia completa";
                articulo.appendChild(enlace);
            }
            seccion.appendChild(articulo);
        });

        document.querySelector("#noticias-contenedor").replaceChildren(seccion);
    }

    mostrarAviso(mensaje) {
        const seccion = document.createElement("section");
        const titulo = document.createElement("h3");
        titulo.textContent = "Noticias";
        seccion.appendChild(titulo);
        const aviso = document.createElement("p");
        aviso.setAttribute("role", "status");
        aviso.textContent = mensaje;
        seccion.appendChild(aviso);
        document.querySelector("#noticias-contenedor").replaceChildren(seccion);
    }
}

const noticias = new Noticias();
noticias.buscar();
