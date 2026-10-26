import xml.etree.ElementTree as ET

class Kml:
    def __init__(self, archivo_xml="etapaEsquema.xml", archivo_kml="etapa.kml"):
        self.archivo_xml = archivo_xml
        self.archivo_kml = archivo_kml
        self.ns = {'uniovi': 'http://www.uniovi.es'}
        self.coordenadas_ruta = []

    def cargar_arbol(self):
        self.arbol = ET.parse(self.archivo_xml)
        self.raiz = self.arbol.getroot()

    def obtener_estilos(self):
        return """
        <Style id="puntoRojo">
            <IconStyle>
                <color>ff0000ff</color>
                <scale>1.2</scale>
                <Icon><href>http://maps.google.com/mapfiles/kml/pushpin/red-pushpin.png</href></Icon>
            </IconStyle>
        </Style>
        <Style id="puntoVerde">
            <IconStyle>
                <color>ff00ff00</color>
                <scale>1.1</scale>
                <Icon><href>http://maps.google.com/mapfiles/kml/pushpin/grn-pushpin.png</href></Icon>
            </IconStyle>
        </Style>
        <Style id="puntoAzul">
            <IconStyle>
                <color>ffff0000</color>
                <scale>1.1</scale>
                <Icon><href>http://maps.google.com/mapfiles/kml/pushpin/blue-pushpin.png</href></Icon>
            </IconStyle>
        </Style>
        <Style id="puntoAmarillo">
            <IconStyle>
                <color>ff00ffff</color>
                <scale>0.8</scale>
                <Icon><href>http://maps.google.com/mapfiles/kml/pushpin/ylw-pushpin.png</href></Icon>
            </IconStyle>
        </Style>
        <Style id="lineaRuta">
            <LineStyle>
                <color>ff00ffff</color>
                <width>4</width>
            </LineStyle>
        </Style>
    """

    def generar_placemark(self, nombre, estilo, lon, lat, alt, descripcion=""):
        return f"""
        <Placemark>
            <name>{nombre}</name>
            <description>{descripcion}</description>
            <styleUrl>#{estilo}</styleUrl>
            <Point>
                <coordinates>{lon},{lat},{alt}</coordinates>
            </Point>
        </Placemark>"""

    def procesar_coordenadas(self):
        kml_cuerpo = ""

        # 1. XPath para Salida (Rojo)
        elem_salida = self.raiz.find('.//uniovi:salida', self.ns)
        nom_salida = elem_salida.text if elem_salida is not None else "Salida"
        lon_s = self.raiz.find('.//uniovi:coordenadas_salida/uniovi:longitud_geo', self.ns).text
        lat_s = self.raiz.find('.//uniovi:coordenadas_salida/uniovi:latitud_geo', self.ns).text
        alt_s = self.raiz.find('.//uniovi:coordenadas_salida/uniovi:altitud', self.ns).text
        self.coordenadas_ruta.append(f"{lon_s},{lat_s},{alt_s}")
        kml_cuerpo += self.generar_placemark(f"Salida: {nom_salida}", "puntoRojo", lon_s, lat_s, alt_s, "Punto de salida oficial")

        # 2. XPath para Hitos (Puertos en Verde, Sprints en Azul)
        hitos = self.raiz.findall('.//uniovi:hitos/uniovi:hito', self.ns)
        for hito in hitos:
            nombre = hito.find('./uniovi:nombre_hito', self.ns).text
            tipo = hito.find('./uniovi:tipo_hito', self.ns).text
            lon = hito.find('./uniovi:longitud_geo', self.ns).text
            lat = hito.find('./uniovi:latitud_geo', self.ns).text
            alt = hito.find('./uniovi:altitud', self.ns).text
            dist = hito.find('./uniovi:distancia', self.ns).text

            if tipo == "Puerto de montaña":
                estilo = "puntoVerde"
            elif tipo == "Sprint intermedio":
                estilo = "puntoAzul"
            else:
                estilo = "puntoAmarillo"

            desc = f"Tipo: {tipo} | Distancia: {dist} km | Altitud: {alt} m"
            kml_cuerpo += self.generar_placemark(nombre, estilo, lon, lat, alt, desc)

        # 3. XPath para Puntos Anónimos (Amarillo)
        puntos = self.raiz.findall('.//uniovi:puntos_anonimos/uniovi:punto', self.ns)
        for idx, punto in enumerate(puntos, start=1):
            elem_nom = punto.find('./uniovi:nombre_punto', self.ns)
            nombre = elem_nom.text if elem_nom is not None else f"Punto intermedio {idx}"
            lon = punto.find('./uniovi:longitud_geo', self.ns).text
            lat = punto.find('./uniovi:latitud_geo', self.ns).text
            alt = punto.find('./uniovi:altitud', self.ns).text
            dist = punto.find('./uniovi:distancia', self.ns).text

            self.coordenadas_ruta.append(f"{lon},{lat},{alt}")
            desc = f"Distancia: {dist} km | Altitud: {alt} m"
            kml_cuerpo += self.generar_placemark(nombre, "puntoAmarillo", lon, lat, alt, desc)

        # 4. XPath para Meta (Rojo)
        elem_meta = self.raiz.find('.//uniovi:llegada', self.ns)
        nom_meta = elem_meta.text if elem_meta is not None else "Meta"
        lon_m = self.raiz.find('.//uniovi:coordenadas_meta/uniovi:longitud_geo', self.ns).text
        lat_m = self.raiz.find('.//uniovi:coordenadas_meta/uniovi:latitud_geo', self.ns).text
        alt_m = self.raiz.find('.//uniovi:coordenadas_meta/uniovi:altitud', self.ns).text
        self.coordenadas_ruta.append(f"{lon_m},{lat_m},{alt_m}")
        kml_cuerpo += self.generar_placemark(f"Meta: {nom_meta}", "puntoRojo", lon_m, lat_m, alt_m, "Punto de meta oficial")

        # 5. Línea de recorrido que une los puntos
        texto_coordenadas_linea = " ".join(self.coordenadas_ruta)
        kml_cuerpo += f"""
        <Placemark>
            <name>Recorrido de la Etapa</name>
            <styleUrl>#lineaRuta</styleUrl>
            <LineString>
                <extrude>1</extrude>
                <tessellate>1</tessellate>
                <coordinates>
                    {texto_coordenadas_linea}
                </coordinates>
            </LineString>
        </Placemark>"""

        return kml_cuerpo

    def escribir_kml(self):
        self.cargar_arbol()
        cuerpo = self.procesar_coordenadas()
        estilos = self.obtener_estilos()

        elem_nombre = self.raiz.find('.//uniovi:nombre', self.ns)
        titulo_etapa = elem_nombre.text if elem_nombre is not None else "Etapa"

        contenido_kml = f"""<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
    <Document>
        <name>{titulo_etapa}</name>
        <description>Ruta generada a partir de XML mediante XPath</description>
{estilos}
{cuerpo}
    </Document>
</kml>"""

        with open(self.archivo_kml, "w", encoding="utf-8") as archivo:
            archivo.write(contenido_kml)

if __name__ == "__main__":
    generador = Kml()
    generador.escribir_kml()