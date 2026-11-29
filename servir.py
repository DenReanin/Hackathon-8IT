"""Sirve la demo estática para pruebas locales."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from panel import PAGINA_PANEL, generar_cartel_pdf, generar_qr


RAIZ = Path(__file__).resolve().parent
RECURSOS_PANEL = {
    "/admin/carteles.js": ("text/javascript; charset=utf-8", "carteles.js"),
    "/admin/carteles.css": ("text/css; charset=utf-8", "carteles.css"),
}
RUTA_PDF = "/admin/cartel.pdf"
EXTENSIONES_PUBLICAS = {
    "datos": {".js"},
    "web": {".css", ".js"},
    "recursos": {".svg", ".webp", ".mp3"},
    "docs": {".webp"},
}


class ArchivosPublicos(SimpleHTTPRequestHandler):
    def send_head(self):
        solicitud = urlsplit(self.path)
        if solicitud.path in {"/admin", "/admin/", "/admin/qr.svg", RUTA_PDF, *RECURSOS_PANEL}:
            return self.servir_panel(solicitud)

        ruta = Path(self.translate_path(self.path)).resolve()
        if ruta == RAIZ and (RAIZ / "index.html").is_file():
            return super().send_head()

        if RAIZ in ruta.parents:
            relativa = ruta.relative_to(RAIZ)
            extensiones = EXTENSIONES_PUBLICAS.get(relativa.parts[0], ())
            if ruta.is_file() and (
                relativa == Path("index.html") or ruta.suffix in extensiones
            ):
                return super().send_head()

        self.send_error(404)
        return None

    def acceso_local(self):
        host = self.headers.get("Host", "").partition(":")[0].lower()
        return self.client_address[0] == "127.0.0.1" and host in {"localhost", "127.0.0.1"}

    def servir_panel(self, solicitud):
        if not self.acceso_local():
            self.send_error(404)
            return None

        if solicitud.path in RECURSOS_PANEL:
            tipo, archivo = RECURSOS_PANEL[solicitud.path]
            return self.responder_panel(200, tipo, (RAIZ / "administracion" / archivo).read_bytes())
        if solicitud.path == RUTA_PDF:
            return self.servir_pdf(solicitud)
        if solicitud.path in {"/admin", "/admin/"}:
            return self.responder_panel(200, "text/html; charset=utf-8", PAGINA_PANEL)

        try:
            url = parse_qs(solicitud.query, max_num_fields=5).get("url", [""])[0]
            imagen = generar_qr(url)
        except ValueError:
            return self.responder_panel(400, "text/plain; charset=utf-8", "Introduce un enlace web válido y corto.".encode())
        except RuntimeError as error:
            return self.responder_panel(503, "text/plain; charset=utf-8", str(error).encode())
        return self.responder_panel(200, "image/svg+xml", imagen)

    def do_POST(self):
        solicitud = urlsplit(self.path)
        if solicitud.path != RUTA_PDF or not self.acceso_local():
            self.send_error(404)
            return
        if self.headers.get_content_type() != "image/png":
            self.send_error(415, "Se requiere una imagen PNG.")
            return
        try:
            longitud = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self.send_error(400)
            return
        if not 0 < longitud <= 6 * 1024 * 1024:
            self.send_error(413, "Imagen vacía o demasiado grande.")
            return
        imagen = self.rfile.read(longitud)
        if len(imagen) != longitud:
            self.send_error(400, "Imagen incompleta.")
            return
        with self.servir_pdf(solicitud, imagen) as respuesta:
            self.copyfile(respuesta, self.wfile)

    def servir_pdf(self, solicitud, imagen_aqr=None):
        try:
            datos = parse_qs(solicitud.query, max_num_fields=5)
            titulo = datos.get("titulo", [""])[0]
            url = datos.get("url", [""])[0]
            pdf = generar_cartel_pdf(titulo, url, imagen_aqr)
        except ValueError as error:
            return self.responder_panel(400, "text/plain; charset=utf-8", str(error).encode())
        except RuntimeError as error:
            return self.responder_panel(503, "text/plain; charset=utf-8", str(error).encode())
        return self.responder_panel(200, "application/pdf", pdf, "cartel-reyes-catolicos.pdf")

    def responder_panel(self, estado, tipo, contenido, archivo=None):
        self.send_response(estado)
        self.send_header("Content-Type", tipo)
        if archivo:
            self.send_header("Content-Disposition", f'attachment; filename="{archivo}"')
        self.send_header("Content-Length", str(len(contenido)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        return BytesIO(contenido)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8000, help="Puerto HTTP")
    parser.add_argument("--lan", action="store_true", help="Permite el acceso desde la red local")
    args = parser.parse_args()
    if not 0 <= args.port <= 65535:
        parser.error("El puerto debe estar entre 0 y 65535")

    host = "0.0.0.0" if args.lan else "127.0.0.1"
    handler = partial(ArchivosPublicos, directory=RAIZ)
    try:
        servidor = ThreadingHTTPServer((host, args.port), handler)
    except OSError as error:
        parser.exit(1, f"No se pudo iniciar el servidor en el puerto {args.port}. {error}\n")

    with servidor:
        print(f"Demo local en http://127.0.0.1:{servidor.server_port}/", flush=True)
        print(f"Panel de carteles en http://127.0.0.1:{servidor.server_port}/admin/", flush=True)
        if args.lan:
            print(f"Desde el móvil usa la IP local del ordenador y el puerto {servidor.server_port}.")
        try:
            servidor.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
