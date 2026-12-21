const OPEN_WEATHER_API_KEY = "18feb334a778414c910bed1f84cadb94";

class Ciudad {
    nombre;
    pais;
    gentilicio;
    poblacion;
    coordenadas;

    constructor(nombre, pais, gentilicio) {
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;
    }

    rellenarAtributos(poblacion, coordenadas) {
        this.poblacion = poblacion;
        this.coordenadas = coordenadas;
    }

    getCiudad(){
        return this.nombre;
    }

    getPais(){
        return this.pais;
    }

    getInformacionSecundaria(){
        const lista = document.createElement("ul");
        const gentilicio = document.createElement("li");
        const poblacion = document.createElement("li");
        gentilicio.textContent = "Gentilicio: " + this.gentilicio;
        poblacion.textContent = "Población: " + this.poblacion;
        lista.appendChild(gentilicio);
        lista.appendChild(poblacion);
        return lista;
    }

    escribeCoordenadas(){
        const coordenadas = document.createElement("p");
        coordenadas.textContent = "Coordenadas: " + this.coordenadas;
        document.querySelector("section:first-of-type").appendChild(coordenadas);
    }

    getMeteorologia() {
        if (OPEN_WEATHER_API_KEY === "AÑADE_AQUI_TU_API_KEY_DE_OPENWEATHERMAP") {
            this.mostrarErrorMeteorologia("Añade tu API key de OpenWeatherMap en js/ciudad.js para consultar el tiempo.");
            return;
        }

        const [latitud, longitud] = this.coordenadas.split(",").map((coordenada) => coordenada.trim());
        $.ajax({
            url: "https://api.openweathermap.org/data/2.5/weather",
            dataType: "xml",
            data: {
                lat: latitud,
                lon: longitud,
                appid: OPEN_WEATHER_API_KEY,
                mode: "xml",
                units: "metric",
                lang: "es"
            }
        })
            .done((respuesta) => this.procesarXML(respuesta))
            .fail(() => this.mostrarErrorMeteorologia("No se pudo obtener la información meteorológica."));
    }

    procesarXML(xml) {
        const actual = $(xml).find("current");
        const clima = {
            temperatura: actual.find("temperature").attr("value"),
            sensacion: actual.find("feels_like").attr("value"),
            humedad: actual.find("humidity").attr("value"),
            presion: actual.find("pressure").attr("value"),
            velocidadViento: actual.find("wind speed").attr("value"),
            direccionViento: actual.find("wind direction").attr("name"),
            gradosViento: actual.find("wind direction").attr("value"),
            salidaSol: actual.find("sun").attr("rise"),
            puestaSol: actual.find("sun").attr("set"),
            icono: actual.find("weather").attr("icon"),
            descripcion: actual.find("weather").attr("value")
        };

        this.mostrarMeteorologia(clima);
    }

    mostrarMeteorologia(clima) {
        const fecha = new Intl.DateTimeFormat("es-ES").format(new Date());
        const seccion = document.createElement("section");
        const titulo = document.createElement("h3");
        titulo.textContent = "El tiempo meteorológico hoy (" + fecha + ")";
        seccion.appendChild(titulo);

        const icono = document.createElement("img");
        icono.src = "https://openweathermap.org/img/wn/" + clima.icono + "@2x.png";
        icono.alt = clima.descripcion || "Condiciones meteorológicas actuales";
        seccion.appendChild(icono);

        const lista = document.createElement("ul");
        const datos = [
            "Temperatura actual: " + clima.temperatura + " °C",
            "Sensación térmica: " + clima.sensacion + " °C",
            "Humedad: " + clima.humedad + " %",
            "Presión atmosférica: " + clima.presion + " hPa",
            "Velocidad del viento: " + clima.velocidadViento + " m/s",
            "Dirección del viento: " + clima.direccionViento + " (" + clima.gradosViento + "°)",
            "Salida del sol: " + this.formatearHora(clima.salidaSol),
            "Puesta del sol: " + this.formatearHora(clima.puestaSol)
        ];
        datos.forEach((dato) => {
            const elemento = document.createElement("li");
            elemento.textContent = dato;
            lista.appendChild(elemento);
        });
        seccion.appendChild(lista);
        document.querySelector("main").appendChild(seccion);
    }

    formatearHora(fecha) {
        if (!fecha) {
            return "No disponible";
        }
        return new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit" })
            .format(new Date(fecha));
    }

    mostrarErrorMeteorologia(mensaje) {
        const seccion = document.createElement("section");
        const titulo = document.createElement("h3");
        titulo.textContent = "El tiempo meteorológico hoy (" + new Intl.DateTimeFormat("es-ES").format(new Date()) + ")";
        const aviso = document.createElement("p");
        aviso.setAttribute("role", "status");
        aviso.textContent = mensaje;
        seccion.append(titulo, aviso);
        document.querySelector("main").appendChild(seccion);
    }
}

let almunecar = new Ciudad("Almuñécar", "España", "almuñequero"); 
almunecar.rellenarAtributos(27544 ,"36.73246, -3.69173");
let seccion = document.createElement("section");

const h3 = document.createElement("h3");
h3.textContent = almunecar.getCiudad() + " - " + almunecar.getPais();

seccion.appendChild(h3);
seccion.appendChild(almunecar.getInformacionSecundaria());

document.querySelector("main").appendChild(seccion);


almunecar.escribeCoordenadas();
almunecar.getMeteorologia();


