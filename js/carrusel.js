class Carrusel {
    busqueda = "lavuelta2026";
    actual = 0;
    maximo = 4;
    fotografias = [];
    imagen;

    getFotografias() {
        $.ajax({
            url: "https://www.flickr.com/services/feeds/photos_public.gne",
            dataType: "jsonp",
            jsonp: "jsoncallback",
            data: {
                format: "json",
                tags: this.busqueda,
                tagmode: "any",
                lang: "es-es"
            }
        })
            .done((respuesta) => {
                this.procesarJSONFotografias(respuesta);
                if (this.fotografias.length === 0) {
                    this.mostrarError();
                    return;
                }
                this.mostrarFotografias();
            })
            .fail(() => this.mostrarError());
    }

    procesarJSONFotografias(respuesta) {
        this.fotografias = respuesta.items
            .filter((foto) => foto.media && foto.media.m)
            .slice(0, 5)
            .map((foto) => ({
                url: foto.media.m.replace(/_m(?=\.[^./?#]+(?:[?#]|$))/i, "_z"),
                titulo: foto.title
            }));
        this.maximo = this.fotografias.length - 1;
    }

    mostrarFotografias() {
        const articulo = $("<article>");
        articulo.append($("<h2>").text("Instantáneas de LaVuelta"));

        this.imagen = $("<img>").attr({
            src: this.fotografias[this.actual].url,
            alt: this.fotografias[this.actual].titulo || "Fotografía relacionada con La Vuelta"
        });
        articulo.append(this.imagen);
        $("#carrusel-contenedor").append(articulo);

        if (this.maximo > 0) {
            setInterval(this.cambiarFotografia.bind(this), 3000);
        }
    }

    cambiarFotografia() {
        this.actual = this.actual === this.maximo ? 0 : this.actual + 1;
        this.imagen.attr({
            src: this.fotografias[this.actual].url,
            alt: this.fotografias[this.actual].titulo || "Fotografía relacionada con La Vuelta"
        });
    }

    mostrarError() {
        const articulo = $("<article>");
        articulo.append($("<h2>").text("Instantáneas de LaVuelta"));
        articulo.append(
            $("<p>")
                .attr("role", "status")
                .text("No se pudieron cargar las fotografías de Flickr.")
        );
        $("#carrusel-contenedor").append(articulo);
    }
}

const carrusel = new Carrusel();
carrusel.getFotografias();
