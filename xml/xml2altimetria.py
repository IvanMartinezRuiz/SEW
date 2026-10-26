import xml.etree.ElementTree as ET

class Svg:
    """Clase para procesar la altimetría de una etapa XML y generar un SVG"""
    def __init__(self, archivo_xml="etapaEsquema.xml", archivo_svg="altimetria.svg"):
        self.archivo_xml = archivo_xml
        self.archivo_svg = archivo_svg
        self.ns = {'uniovi': 'http://www.uniovi.es'}
        
        # Parámetros del lienzo SVG
        self.ancho = 1200
        self.alto = 600
        self.margen_izq = 80
        self.margen_der = 60
        self.margen_sup = 80
        self.margen_inf = 140
        self.suelo_y = self.alto - self.margen_inf
        
        self.puntos = []  # Lista de tuplas: (distancia_km, altitud_m, nombre)

    def leer_xml(self):
        """Extrae la información mediante expresiones XPath obligatorias"""
        arbol = ET.parse(self.archivo_xml)
        raiz = arbol.getroot()

        # 1. XPath para Salida (distancia 0.0 km)
        elem_salida = raiz.find('.//uniovi:salida', self.ns)
        nom_salida = elem_salida.text if elem_salida is not None else "Salida"
        alt_s = float(raiz.find('.//uniovi:coordenadas_salida/uniovi:altitud', self.ns).text)
        self.puntos.append((0.0, alt_s, f"Salida: {nom_salida}"))

        # 2. XPath para Hitos
        for hito in raiz.findall('.//uniovi:hitos/uniovi:hito', self.ns):
            nombre = hito.find('./uniovi:nombre_hito', self.ns).text
            alt = float(hito.find('./uniovi:altitud', self.ns).text)
            dist = float(hito.find('./uniovi:distancia', self.ns).text)
            self.puntos.append((dist, alt, nombre))

        # 3. XPath para Puntos Anónimos
        for punto in raiz.findall('.//uniovi:puntos_anonimos/uniovi:punto', self.ns):
            elem_nom = punto.find('./uniovi:nombre_punto', self.ns)
            nombre = elem_nom.text if elem_nom is not None else ""
            alt = float(punto.find('./uniovi:altitud', self.ns).text)
            dist = float(punto.find('./uniovi:distancia', self.ns).text)
            self.puntos.append((dist, alt, nombre))

        # 4. XPath para Meta (longitud total de la etapa)
        elem_meta = raiz.find('.//uniovi:llegada', self.ns)
        nom_meta = elem_meta.text if elem_meta is not None else "Meta"
        alt_m = float(raiz.find('.//uniovi:coordenadas_meta/uniovi:altitud', self.ns).text)
        dist_total = float(raiz.find('.//uniovi:longitud', self.ns).text)
        self.puntos.append((dist_total, alt_m, f"Meta: {nom_meta}"))

        # Ordenar los puntos cronológicamente por su distancia
        self.puntos.sort(key=lambda p: p[0])

    def transformar_x(self, distancia, dist_max):
        """Mapea km al ancho en píxeles del SVG"""
        escala_x = (self.ancho - self.margen_izq - self.margen_der) / dist_max
        return self.margen_izq + (distancia * escala_x)

    def transformar_y(self, altitud, alt_max):
        """Mapea altitud (m) invirtiendo el eje Y de SVG"""
        area_util_y = self.suelo_y - self.margen_sup
        escala_y = area_util_y / alt_max
        return self.suelo_y - (altitud * escala_y)

    def generar_svg(self):
        """Construye y escribe el documento SVG"""
        self.leer_xml()
        
        dist_max = max(p[0] for p in self.puntos)
        # Margen superior para que el puerto más alto no toque el techo
        alt_max = max(p[1] for p in self.puntos) * 1.15
        if alt_max == 0:
            alt_max = 100

        # Cálculo de coordenadas mapeadas a píxeles
        coords_svg = []
        for dist, alt, nom in self.puntos:
            cx = self.transformar_x(dist, dist_max)
            cy = self.transformar_y(alt, alt_max)
            coords_svg.append((cx, cy, dist, alt, nom))

        svg_lineas = []
        
        # Cabecera SVG
        svg_lineas.append(f'<svg xmlns="http://www.w3.org/2000/svg" version="1.1" '
                          f'width="100%" height="100%" viewBox="0 0 {self.ancho} {self.alto}">')
        
        # Fondo y Título
        svg_lineas.append('  <rect width="100%" height="100%" fill="#ffffff"/>')
        svg_lineas.append(f'  <text x="{self.ancho / 2}" y="40" font-family="sans-serif" font-size="20" '
                          f'font-weight="bold" text-anchor="middle" fill="#222">Perfil Altimétrico: Puçol a Xeraco</text>')

        # Polilínea cerrada con efecto suelo y relleno rojizo (estilo La Vuelta)
        puntos_polilinea = [f"{coords_svg[0][0]},{self.suelo_y}"]  # Inicio en el suelo
        for cx, cy, _, _, _ in coords_svg:
            puntos_polilinea.append(f"{cx:.1f},{cy:.1f}")
        puntos_polilinea.append(f"{coords_svg[-1][0]},{self.suelo_y}")  # Fin en el suelo
        puntos_str = " ".join(puntos_polilinea)

        svg_lineas.append(f'  <polyline points="{puntos_str}" fill="#d32f2f" stroke="#b71c1c" stroke-width="2"/>')

        # Eje horizontal (Línea de suelo)
        svg_lineas.append(f'  <line x1="{self.margen_izq}" y1="{self.suelo_y}" '
                          f'x2="{self.ancho - self.margen_der}" y2="{self.suelo_y}" stroke="#000000" stroke-width="2"/>')

        # Textos verticales con nombres y cotas (rotados 90 grados como en el ejemplo)
        for cx, cy, dist, alt, nom in coords_svg:
            # Marcador vertical suave hasta el suelo
            svg_lineas.append(f'  <line x1="{cx:.1f}" y1="{cy:.1f}" x2="{cx:.1f}" y2="{self.suelo_y}" '
                              f'stroke="#888888" stroke-dasharray="2,2" stroke-width="1"/>')
            
            # Punto en la cima
            svg_lineas.append(f'  <circle cx="{cx:.1f}" cy="{cy:.1f}" r="3" fill="#b71c1c"/>')

            # Si el punto tiene nombre, se añade el texto vertical debajo del suelo
            if nom:
                etiqueta = f"{nom} ({int(alt)} m)"
                svg_lineas.append(f'  <text x="{cx:.1f}" y="{self.suelo_y + 10}" font-family="sans-serif" '
                                  f'font-size="10" fill="#111" '
                                  f'transform="rotate(90 {cx:.1f} {self.suelo_y + 10})">{etiqueta}</text>')

        # Cierre SVG
        svg_lineas.append('</svg>')

        with open(self.archivo_svg, "w", encoding="utf-8") as f:
            f.write("\n".join(svg_lineas))

if __name__ == "__main__":
    app = Svg()
    app.generar_svg()