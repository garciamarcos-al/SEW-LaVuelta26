import xml.etree.ElementTree as ET
from pathlib import Path

class XmlToKml(object):
    """
    Clase totalmente orientada a objetos para procesar el XML de la etapa 
    y generar el archivo KML de planimetría mediante expresiones XPath.
    """
    def __init__(self, xml_file):
        """
        Inicializa el árbol XML, registra el espacio de nombres y crea la estructura raíz del KML.
        """
        self.xml_file = xml_file
        self.tree = ET.parse(xml_file)
        self.root = self.tree.getroot()
        
        self.ns = {'uni': 'http://www.uniovi.es'}
        
        self.kml_raiz = ET.Element('kml', xmlns="http://www.opengis.net/kml/2.2")
        self.kml_doc = ET.SubElement(self.kml_raiz, 'Document')

    def add_placemark(self, nombre, descripcion, long, lat, alt, color_hex):
        """
        Añade un elemento <Placemark> con un punto <Point> y un color personalizado de icono.
        """
        pm = ET.SubElement(self.kml_doc, 'Placemark')
        ET.SubElement(pm, 'name').text = nombre
        if descripcion:
            ET.SubElement(pm, 'description').text = descripcion
            
        estilo = ET.SubElement(pm, 'Style')
        icon_style = ET.SubElement(estilo, 'IconStyle')
        ET.SubElement(icon_style, 'color').text = color_hex
        
        punto = ET.SubElement(pm, 'Point')
        ET.SubElement(punto, 'coordinates').text = f"{long},{lat},{alt}"
        ET.SubElement(punto, 'altitudeMode').text = 'relativeToGround'

    def add_line_string(self, nombre, lista_coordenadas, color_hex, ancho):
        """
        Añade un elemento <Placemark> con una línea <LineString> que representa la planimetría de la ruta.
        """
        pm = ET.SubElement(self.kml_doc, 'Placemark')
        ET.SubElement(pm, 'name').text = nombre
        
        ls = ET.SubElement(pm, 'LineString')
        ET.SubElement(ls, 'extrude').text = '1'
        ET.SubElement(ls, 'tessellation').text = '1'
        ET.SubElement(ls, 'coordinates').text = lista_coordenadas
        ET.SubElement(ls, 'altitudeMode').text = 'relativeToGround'

        estilo = ET.SubElement(pm, 'Style')
        linea = ET.SubElement(estilo, 'LineStyle')
        ET.SubElement(linea, 'color').text = color_hex
        ET.SubElement(linea, 'width').text = str(ancho)

    def procesar_datos(self):
        """
        Extrae la información del XML utilizando expresiones XPath y construye los elementos KML.
        """

        nombre_etapa_elem = self.root.find('.//uni:etapa/uni:nombre', self.ns)
        nombre_etapa = nombre_etapa_elem.text if nombre_etapa_elem is not None else "Etapa"

        coordenadas_ruta = []

        inicio_lat = float(self.root.find('.//uni:etapa/uni:punto-inicio/uni:latitud', self.ns).text)
        inicio_long = float(self.root.find('.//uni:etapa/uni:punto-inicio/uni:longitud', self.ns).text)
        inicio_alt = float(self.root.find('.//uni:etapa/uni:punto-inicio/uni:altitud', self.ns).text)
        lugar_inicio = self.root.find('.//uni:etapa/uni:lugar-inicio', self.ns).text
        
        self.add_placemark(f"Salida: {lugar_inicio}", "Punto de salida de la etapa", inicio_long, inicio_lat, inicio_alt, 'ff0000ff')
        coordenadas_ruta.append((inicio_long, inicio_lat, inicio_alt, 0.0))

        puntos_anonimos = self.root.findall('.//uni:etapa/uni:puntos-anonimos/uni:punto', self.ns)
        for p in puntos_anonimos:
            p_nombre_elem = p.find('uni:nombre', self.ns)
            p_lat = float(p.find('uni:latitud', self.ns).text)
            p_long = float(p.find('uni:longitud', self.ns).text)
            p_alt = float(p.find('uni:altitud', self.ns).text)
            p_dist = float(p.find('uni:distancia-inicio', self.ns).text)
            
            if p_nombre_elem is not None and p_nombre_elem.text:
                self.add_placemark(p_nombre_elem.text, f"Punto anónimo - Distancia: {p_dist} km", p_long, p_lat, p_alt, 'ff00ffff')
            coordenadas_ruta.append((p_long, p_lat, p_alt, p_dist))

        puertos = self.root.findall('.//uni:etapa/uni:hitos/uni:puerto-montaña', self.ns)
        for puerto in puertos:
            cat = puerto.attrib.get('categoria', '')
            p_lat = float(puerto.find('uni:latitud', self.ns).text)
            p_long = float(puerto.find('uni:longitud', self.ns).text)
            p_alt = float(puerto.find('uni:altitud', self.ns).text)
            p_dist = float(puerto.find('uni:distancia-inicio', self.ns).text)
            
            self.add_placemark(f"Puerto de montaña ({cat})", f"Categoría: {cat} - Distancia: {p_dist} km", p_long, p_lat, p_alt, 'ff00ff00')
            coordenadas_ruta.append((p_long, p_lat, p_alt, p_dist))

        sprints = self.root.findall('.//uni:etapa/uni:hitos/uni:sprint-medio', self.ns)
        for sprint in sprints:
            s_lat = float(sprint.find('uni:latitud', self.ns).text)
            s_long = float(sprint.find('uni:longitud', self.ns).text)
            s_alt = float(sprint.find('uni:altitud', self.ns).text)
            s_dist = float(sprint.find('uni:distancia-inicio', self.ns).text)
            
            self.add_placemark("Sprint Intermedio", f"Sprint medio - Distancia: {s_dist} km", s_long, s_lat, s_alt, 'ffff0000')
            coordenadas_ruta.append((s_long, s_lat, s_alt, s_dist))

        fin_lat = float(self.root.find('.//uni:etapa/uni:punto-final/uni:latitud', self.ns).text)
        fin_long = float(self.root.find('.//uni:etapa/uni:punto-final/uni:longitud', self.ns).text)
        fin_alt = float(self.root.find('.//uni:etapa/uni:punto-final/uni:altitud', self.ns).text)
        lugar_final = self.root.find('.//uni:etapa/uni:lugar-final', self.ns).text
        
        dist_total = float(self.root.find('.//uni:etapa/uni:distancia', self.ns).text)
        
        self.add_placemark(f"Meta: {lugar_final}", "Punto de llegada de la etapa", fin_long, fin_lat, fin_alt, 'ff0000ff')
        coordenadas_ruta.append((fin_long, fin_lat, fin_alt, dist_total))

        coordenadas_ruta.sort(key=lambda x: x[3])

        str_coordenadas = "\n".join([f"{lon},{lat},{alt}" for lon, lat, alt, _ in coordenadas_ruta])
        
        self.add_line_string(f"Planimetría: {nombre_etapa}", str_coordenadas, 'ff00aaff', '5')

    def escribir_kml(self, nombre_archivo):
        """
        Escribe el documento KML resultante en disco con codificación UTF-8 e indentación legible.
        """
        arbol = ET.ElementTree(self.kml_raiz)
        ET.indent(arbol)
        arbol.write(nombre_archivo, encoding='utf-8', xml_declaration=True)
        print(f"¡Archivo KML generado con éxito: '{nombre_archivo}'!")

def main():
    directorio_script = Path(__file__).resolve().parent
    xml_nombre = directorio_script / "etapaEsquema.xml"
    kml_nombre = directorio_script / "etapa.kml"
    
    print(f"Leyendo '{xml_nombre}' y aplicando expresiones XPath...")
    conversor = XmlToKml(xml_nombre)
    conversor.procesar_datos()
    conversor.escribir_kml(kml_nombre)

if __name__ == "__main__":
    main()
