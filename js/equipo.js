
class Ciclista{
    dorsal;
    nacionalidad;
    nacionalidad_codigo;
    nombre;
    apellidos;
    fecha_nacimiento;

    constructor(dorsal, nacionalidad, nacionalidad_codigo, nombre, apellidos, fecha_nacimiento) {
        this.dorsal = dorsal;
        this.nacionalidad = nacionalidad;
        this.nacionalidad_codigo = nacionalidad_codigo;
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.fecha_nacimiento = fecha_nacimiento;
    }

    getNombreCompleto(){
        return this.nombre + " - " + this.apellidos;
    }

    getDorsal(){
        return this.dorsal;
    }

    getInformacionAdicional(){
        return this.fecha_nacimiento + ", " + this.nacionalidad;
    }
}

class Equipo{
    nombre;
    codigo;
    pais;
    director;
    categoria;
    web;
    alineacion = [];

    constructor(nombre, codigo, pais) {
        this.nombre = nombre;
        this.codigo = codigo;
        this.pais = pais;
    }

    rellenarAtributos(director, categoria, web){
        this.director = director;
        this.categoria = categoria;
        this.web = web;
    }

    datosBasicos(){
        var datos = this.nombre + " - " + this.codigo;
        return datos;
    }

    getPais(){
        return this.pais;
    }

    getInformacionSecundaria(){
        const lista = document.createElement("ul");
        const director = document.createElement("li");
        const categoria = document.createElement("li");
        director.textContent = "Director: " + this.director;
        categoria.textContent = "Categoría: " + this.categoria;
        lista.appendChild(director);
        lista.appendChild(categoria);
        return lista;  
    }

    getPaginaWeb(){
        const web = document.createElement("a");
        web.textContent = "Página web del equipo";
        web.href = this.web;
        document.querySelector("section:first-of-type").appendChild(web);
    }

    async leerEquipo(){
        var data = await fetch("js/lavuelta.json")
        .then(response => response.json())
        .then(data => {
           return data.equipos.find(equipo => equipo.codigo_uci === this.codigo);
        });
        return data;
    }

    alinearCiclistas(ciclistas = []){
        ciclistas.forEach(ciclista => {
            var cic = new Ciclista(
                ciclista.dorsal, 
                ciclista.nacionalidad, 
                ciclista.nacionalidad_codigo, 
                ciclista.nombre, 
                ciclista.apellidos, 
                ciclista.fecha_nacimiento);
            this.alineacion.push(cic);
        })
    }

    mostrarAlineacion(){
        const seccion = document.createElement("section");
        const h3 = document.createElement("h3");
        h3.textContent = "Alineación de corredores";
        seccion.appendChild(h3);
        for(var ciclista of this.alineacion){
            const articulo = document.createElement("article");
            const h4 = document.createElement("h4");
            h4.textContent = ciclista.getNombreCompleto();
            articulo.appendChild(h4);

            const imagen = document.createElement("img");
            imagen.src = "./multimedia/ciclismo.png";
            imagen.alt = "Imagen de un ciclista";
            imagen.width = 128;
            imagen.height = 128;
            articulo.appendChild(imagen);

            const dorsal = document.createElement("p");
            dorsal.textContent = ciclista.getDorsal();
            articulo.appendChild(dorsal);

            const info = document.createElement("p");
            info.textContent = ciclista.getInformacionAdicional();
            articulo.appendChild(info);

            seccion.appendChild(articulo);
        }
        document.querySelector("main").appendChild(seccion);
    }    
}

let equipo = new Equipo("EF EDUCATION EASYPOST", "EFE", "Estados Unidos"); 
equipo.rellenarAtributos("GARATE CEPA Juan Manuel","UCI WorldTeam", "https://www.lavuelta.es/es/equipo/EFE/ef-education-easypost");
let seccion = document.createElement("section");
const h3 = document.createElement("h3");
h3.textContent = equipo.datosBasicos() + " - " + equipo.getPais();

seccion.appendChild(h3);
seccion.appendChild(equipo.getInformacionSecundaria());

document.querySelector("main").appendChild(seccion);

equipo.getPaginaWeb();

equipo.leerEquipo().then(data => {
    equipo.alinearCiclistas(data.corredores);
    equipo.mostrarAlineacion();
});