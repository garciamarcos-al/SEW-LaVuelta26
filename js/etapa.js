class Etapa {
    constructor() {
        this.input = document.getElementById("archivoXML");
        this.input.addEventListener("change", () => this.cargarArchivo());
    }

    cargarArchivo() {
        const archivo = this.input.files[0];
        if (!archivo) return;

        const lector = new FileReader();
        lector.addEventListener("load", () => {
            this.xml = new DOMParser().parseFromString(lector.result, "application/xml");
            if (this.xml.querySelector("parsererror")) {
                this.mostrarError("El archivo seleccionado no contiene XML válido.");
                return;
            }
            this.procesarXML();
        });
        lector.addEventListener("error", () => this.mostrarError("No se pudo leer el archivo seleccionado."));
        lector.readAsText(archivo);
    }

    valor(nombre, contexto = this.xml) {
        const elemento = contexto.getElementsByTagNameNS("*", nombre)[0];
        return elemento ? elemento.textContent.trim() : "No disponible";
    }

    elementos(nombre, contexto = this.xml) {
        return Array.from(contexto.getElementsByTagNameNS("*", nombre));
    }

    procesarXML() {
        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();
        new CargadorKML("xml/etapa.kml").leerArchivoKML();
        this.limpiarSelector();
    }

    actualizarTitulo() {
        const numero = this.valor("numero");
        const salida = this.valor("lugar-inicio");
        const llegada = this.valor("lugar-final");
        const fecha = this.valor("fecha");
        $("main > h2").text(`Etapa ${numero}: ${salida} a ${llegada} (${fecha})`);
    }

    crearSeccion(titulo) {
        const seccion = $("<section>");
        $("<h3>").text(titulo).appendTo(seccion);
        return seccion;
    }

    generarInformacionGeneral() {
        const seccion = this.crearSeccion("Datos");
        const lista = $("<ul>");
        const inicio = this.elementos("punto-inicio")[0];
        const final = this.elementos("punto-final")[0];
        const coordenadas = (punto) => `${this.valor("latitud", punto)}, ${this.valor("longitud", punto)}`;
        [
            `Longitud: ${this.valor("distancia")} km`,
            `Desnivel: ${this.valor("desnivel")} m`,
            `Coordenadas de salida: ${coordenadas(inicio)}`,
            `Coordenadas de meta: ${coordenadas(final)}`,
            `Tiempo del ganador: ${this.valor("tiempo")}`
        ].forEach((dato) => $("<li>").text(dato).appendTo(lista));
        lista.appendTo(seccion);

        $("<h4>").text("Referencias").appendTo(seccion);
        const referencias = $("<ul>");
        this.elementos("enlace").forEach((enlace) => {
            $("<li>").append(
                $("<a>").attr({ href: enlace.textContent.trim(), target: "_blank", rel: "noopener noreferrer" })
                    .text(enlace.textContent.trim())
            ).appendTo(referencias);
        });
        referencias.appendTo(seccion);
        $("main > h2").after(seccion);
    }

    generarClasificaciones() {
        const seccion = this.crearSeccion("Clasificaciones");
        [
            ["Clasificación de etapa", "clasificacion-etapa", "corredor"],
            ["Clasificación general", "clasificacion-global", "corredor"],
            ["Clasificación general por equipos", "clasificacion-equipos", "equipo"]
        ].forEach(([titulo, nombreGrupo, nombreElemento]) => {
            $("<h4>").text(titulo).appendTo(seccion);
            const lista = $("<ol>");
            const grupo = this.elementos(nombreGrupo)[0];
            const resultados = grupo ? this.elementos(nombreElemento, grupo) : [];
            resultados.forEach((resultado) => {
                const nombre = this.valor("nombre", resultado);
                const marca = this.valor("marca", resultado);
                const diferencia = this.valor("diferencia-tiempo", resultado);
                $("<li>").text(`${nombre} — ${marca} (diferencia: ${diferencia})`).appendTo(lista);
            });
            if (resultados.length === 0) $("<li>").text("Sin resultados disponibles.").appendTo(lista);
            lista.appendTo(seccion);
        });
        $("main").append(seccion);
    }

    generarMultimedia() {
        const seccion = this.crearSeccion("Multimedia");
        const grupos = [["fotos", "foto", "img"], ["videos", "video", "video"], ["podcasts", "podcast", "audio"]];
        grupos.forEach(([grupoNombre, elementoNombre, etiqueta]) => {
            const grupo = this.elementos(grupoNombre)[0];
            if (!grupo) return;
            this.elementos(elementoNombre, grupo).forEach((recurso) => {
                const ruta = recurso.textContent.trim();
                const media = document.createElement(etiqueta);
                if (etiqueta === "img") {
                    media.src = ruta;
                    media.alt = `Imagen de la etapa: ${ruta.split("/").pop()}`;
                } else {
                    media.controls = true;
                    const fuente = document.createElement("source");
                    fuente.src = ruta;
                    media.appendChild(fuente);
                    media.append("El navegador no puede reproducir este archivo.");
                }
                seccion.append(media);
            });
        });
        $("main").append(seccion);
    }

    generarAltimetria() {
        const seccion = this.crearSeccion("Altimetría");
        $("<img>").attr({ src: "xml/altimetria.svg", alt: "Perfil altimétrico de la etapa" }).appendTo(seccion);
        $("main").append(seccion);
    }

    mostrarError(mensaje) {
        const aviso = document.createElement("p");
        aviso.setAttribute("role", "alert");
        aviso.textContent = mensaje;
        document.querySelector("main").appendChild(aviso);
    }

    limpiarSelector() {
        this.input.remove();
        document.querySelector("label[for='archivoXML']")?.remove();
    }
}

class CargadorKML {
    constructor(rutaKml) {
        this.ruta_kml = rutaKml;
        this.puntos_kml = [];
        this.salida = null;
    }

    async leerArchivoKML() {
        try {
            const respuesta = await fetch(this.ruta_kml);
            if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
            this.xml = new DOMParser().parseFromString(await respuesta.text(), "application/xml");
            if (this.xml.querySelector("parsererror")) throw new Error("KML inválido");
            this.procesarArchivoKML();
            this.insertarCapaKML();
        } catch (error) {
            console.error("Error al leer el KML:", error);
            const seccion = this.crearContenedor();
            const aviso = document.createElement("p");
            aviso.setAttribute("role", "status");
            aviso.textContent = "No se pudo cargar el mapa de la etapa.";
            seccion.appendChild(aviso);
        }
    }

    elementosKML(nombre, contexto = this.xml) {
        return Array.from(contexto.getElementsByTagNameNS("*", nombre));
    }

    procesarArchivoKML() {
        const coordenadas = this.elementosKML("LineString")[0]?.getElementsByTagNameNS("*", "coordinates")[0]?.textContent.trim();
        if (!coordenadas) throw new Error("El KML no incluye la línea de recorrido.");
        this.puntos_kml = coordenadas.split(/\s+/).map((coordenada) => {
            const [longitud, latitud] = coordenada.split(",").map(Number);
            return { latitud, longitud };
        }).filter((punto) => Number.isFinite(punto.latitud) && Number.isFinite(punto.longitud));
        const placemarks = this.elementosKML("Placemark");
        const salida = placemarks.find((placemark) =>
            this.elementosKML("name", placemark)[0]?.textContent.trim().startsWith("Salida")
        );
        const punto = salida && this.elementosKML("Point", salida)[0];
        const coordenadaSalida = punto && this.elementosKML("coordinates", punto)[0]?.textContent.trim();
        if (coordenadaSalida) {
            const [longitud, latitud] = coordenadaSalida.split(",").map(Number);
            this.salida = { latitud, longitud };
        } else if (this.puntos_kml.length) {
            this.salida = this.puntos_kml[0];
        }
        if (!this.puntos_kml.length || !this.salida) throw new Error("No hay coordenadas suficientes para dibujar el mapa.");
    }

    crearContenedor() {
        const seccion = document.createElement("section");
        const titulo = document.createElement("h3");
        titulo.textContent = "Mapa dinámico";
        const mapa = document.createElement("div");
        mapa.id = "mapa-etapa";
        mapa.setAttribute("role", "img");
        mapa.setAttribute("aria-label", "Mapa del recorrido de la etapa");
        seccion.append(titulo, mapa);
        document.querySelector("main").appendChild(seccion);
        return seccion;
    }

    insertarCapaKML() {
        this.crearContenedor();
        const mapa = L.map("mapa-etapa");
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "&copy; OpenStreetMap contributors",
            maxZoom: 19
        }).addTo(mapa);
        const recorrido = this.puntos_kml.map((punto) => [punto.latitud, punto.longitud]);
        const linea = L.polyline(recorrido, { color: "red", weight: 5 }).addTo(mapa);
        L.marker([this.salida.latitud, this.salida.longitud]).addTo(mapa).bindPopup("Salida de la etapa");
        mapa.fitBounds(linea.getBounds(), { padding: [16, 16] });
    }
}

document.addEventListener("DOMContentLoaded", () => new Etapa());
