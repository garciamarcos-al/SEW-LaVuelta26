import xml.etree.ElementTree as ET
from pathlib import Path

class Svg(object):
    def __init__(self):
        """
        Crea el elemento raíz, el espacio de nombres y la versión
        """
        self.raiz = ET.Element(
            'svg',
            xmlns="http://www.w3.org/2000/svg",
            version="2.0",
            viewBox="0 0 1300 700",
            width="640",
            height="345"
        )

    def addRect(self, x, y, width, height, fill, strokeWidth, stroke):
        ET.SubElement(self.raiz, 'rect',
                      x=str(x), y=str(y),
                      width=str(width), height=str(height),
                      fill=fill, 
                      strokeWidth=str(strokeWidth),
                      stroke=stroke)
        
    def addCircle(self, cx, cy, r, fill):
        ET.SubElement(self.raiz, 'circle',
                      cx=str(cx), cy=str(cy),
                      r=str(r),
                      fill=fill)
        
    def addLine(self, x1, y1, x2, y2, stroke, strokeWith):
        ET.SubElement(self.raiz, 'line',
                      x1=str(x1), y1=str(y1),
                      x2=str(x2), y2=str(y2),
                      stroke=stroke,
                      strokeWith=str(strokeWith))

    def addPolyline(self, points, stroke, strokeWith, fill):
        ET.SubElement(self.raiz, 'polyline',
                      points=points,
                      stroke=stroke,
                      strokeWith=str(strokeWith),
                      fill=fill)
        
    def addText(self, texto, x, y, fontFamily, fontSize, style):
        ET.SubElement(self.raiz, 'text',
                      x=str(x), y=str(y),
                      fontFamily=fontFamily,
                      fontSize=str(fontSize),
                      style=style).text = texto

    def escribir(self, nombreArchivoSVG):
        arbol = ET.ElementTree(self.raiz)
        ET.indent(arbol)
        arbol.write(nombreArchivoSVG, encoding='utf-8', xml_declaration=True)


class AltimetriaSvg(Svg):
    """
    Clase orientada a objetos para extraer los datos de la etapa mediante XPath,
    excluyendo sprints y puertos de montaña, y generando la altimetría limpia en SVG.
    """
    def __init__(self, xml_file):
        super().__init__()
        self.xml_file = xml_file
        self.tree = ET.parse(xml_file)
        self.root = self.tree.getroot()
        self.ns = {'uni': 'http://www.uniovi.es'}
        
        self.svg_width = 1300
        self.svg_height = 700
        self.margin_left = 90
        self.margin_right = 50
        self.margin_top = 60
        self.margin_bottom = 220 

    def procesar_y_dibujar(self):
        """
        Extrae la altimetría, distancias y nombres de salida, meta y puntos anónimos usando XPath.
        """
        # 1. Extraer metadatos de la etapa
        nombre_etapa_elem = self.root.find('.//uni:etapa/uni:nombre', self.ns)
        nombre_etapa = nombre_etapa_elem.text if nombre_etapa_elem is not None else "Etapa"
        
        dist_elem = self.root.find('.//uni:etapa/uni:distancia', self.ns)
        dist_total = float(dist_elem.text) if dist_elem is not None else 192.8
        
        puntos_perfil = []

        inicio_lat = self.root.find('.//uni:etapa/uni:punto-inicio/uni:latitud', self.ns)
        alt_inicio = float(self.root.find('.//uni:etapa/uni:punto-inicio/uni:altitud', self.ns).text)
        lugar_inicio = self.root.find('.//uni:etapa/uni:lugar-inicio', self.ns).text
        puntos_perfil.append((0.0, alt_inicio, f"Salida: {lugar_inicio}", "salida"))

        for p in self.root.findall('.//uni:etapa/uni:puntos-anonimos/uni:punto', self.ns):
            nombre_p = p.find('uni:nombre', self.ns)
            n_txt = nombre_p.text if nombre_p is not None and nombre_p.text else ""
            d_p = float(p.find('uni:distancia-inicio', self.ns).text)
            a_p = float(p.find('uni:altitud', self.ns).text)
            puntos_perfil.append((d_p, a_p, n_txt, "anonimo"))

        alt_final = float(self.root.find('.//uni:etapa/uni:punto-final/uni:altitud', self.ns).text)
        lugar_final = self.root.find('.//uni:etapa/uni:lugar-final', self.ns).text
        puntos_perfil.append((dist_total, alt_final, f"Meta: {lugar_final}", "meta"))

        puntos_perfil.sort(key=lambda x: x[0])

        max_dist = dist_total
        altitudes = [p[1] for p in puntos_perfil]
        max_alt = max(altitudes) * 1.15

        graph_width = self.svg_width - self.margin_left - self.margin_right
        graph_height = self.svg_height - self.margin_top - self.margin_bottom
        origin_x = self.margin_left
        origin_y = self.svg_height - self.margin_bottom

        def scale_x(d):
            return origin_x + (d / max_dist) * graph_width

        def scale_y(a):
            return origin_y - (a / max_alt) * graph_height

        self.addRect(0, 0, self.svg_width, self.svg_height, '#f8f9fa', 1, '#dee2e6')

        self.addText(f"Altimetría Etapa: {nombre_etapa}", self.svg_width / 2, 35, 
                     "Arial", 22, "text-anchor: middle; font-weight: bold; fill: #333333;")

        self.addLine(origin_x, origin_y, origin_x + graph_width, origin_y, '#6c757d', 2)
        self.addLine(origin_x, origin_y, origin_x, origin_y - graph_height, '#6c757d', 2)

        for alt_ref in range(0, int(max_alt) + 1, 300):
            y_pos = scale_y(alt_ref)
            self.addLine(origin_x, y_pos, origin_x + graph_width, y_pos, '#e9ecef', 1)
            self.addText(f"{alt_ref}m", origin_x - 55, y_pos + 5, "Arial", 12, "fill: #6c757d;")

        coords_polyline = [f"{scale_x(0)},{origin_y}"]
        for d, a, _, _ in puntos_perfil:
            coords_polyline.append(f"{scale_x(d)},{scale_y(a)}")
        coords_polyline.append(f"{scale_x(max_dist)},{origin_y}")
        
        self.addPolyline(" ".join(coords_polyline), 'none', 0, 'rgba(30, 144, 255, 0.2)')

        line_profile_coords = " ".join([f"{scale_x(d)},{scale_y(a)}" for d, a, _, _ in puntos_perfil])
        self.addPolyline(line_profile_coords, '#1e90ff', 3, 'none')

        columnas_etiquetas = []
        ancho_etiqueta = 9
        etiqueta_y = origin_y + 7
        etiqueta_font_size = 7.5
        for index, (d, a, nombre_etiqueta, tipo) in enumerate(puntos_perfil):
            if tipo == "anonimo" and not nombre_etiqueta:
                continue
            cx = scale_x(d)
            cy = scale_y(a)

            if tipo in ["salida", "meta"]:
                color_punto = '#dc3545'
            else:
                color_punto = '#ffc107'

            self.addCircle(cx, cy, 6, color_punto)

            texto_etiqueta = nombre_etiqueta
            etiqueta_deseada = cx + 4 if tipo != "meta" else cx - 8
            minimo_x = origin_x + 3
            maximo_x = origin_x + graph_width - 3
            candidatos = [etiqueta_deseada]
            for desplazamiento in range(1, 13):
                candidatos.extend([etiqueta_deseada - desplazamiento * ancho_etiqueta,
                                   etiqueta_deseada + desplazamiento * ancho_etiqueta])
            candidatos = sorted(
                (x for x in candidatos if minimo_x <= x <= maximo_x),
                key=lambda x: abs(x - etiqueta_deseada)
            )
            etiqueta_x = next(
                (x for x in candidatos
                 if all(abs(x - usada) >= ancho_etiqueta for usada in columnas_etiquetas)),
                min(max(etiqueta_deseada, minimo_x), maximo_x)
            )
            columnas_etiquetas.append(etiqueta_x)
            if abs(etiqueta_x - cx) > ancho_etiqueta:
                self.addLine(cx, origin_y + 4, etiqueta_x, origin_y + 4, '#adb5bd', 1)

            self.addText(texto_etiqueta, etiqueta_x, etiqueta_y,
                         "Arial", etiqueta_font_size,
                         "writing-mode: tb; glyph-orientation-vertical: 0; fill: #212529;")


def main():
    directorio_script = Path(__file__).resolve().parent
    xml_nombre = directorio_script / "etapaEsquema.xml"
    svg_nombre = directorio_script / "altimetria.svg"
    
    print(f"Leyendo '{xml_nombre}' y generando altimetría")
    conversor = AltimetriaSvg(xml_nombre)
    conversor.procesar_y_dibujar()
    conversor.escribir(svg_nombre)
    print(f"¡Archivo SVG generado con éxito: '{svg_nombre}'!")

if __name__ == "__main__":
    main()
