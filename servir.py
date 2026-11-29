"""Sirve la demo estática para pruebas locales."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from panel import PAGINA_PANEL, SCRIPT_PANEL, generar_qr


RAIZ = Path(__file__).resolve().parent
EXTENSIONES_PUBLICAS = {
    "datos": {".js"},
    "web": {".css", ".js"},
    "recursos": {".svg", ".webp", ".mp3"},
    "docs": {".webp"},
}


class ArchivosPublicos(SimpleHTTPRequestHandler):
    def send_head(self):
        solicitud = urlsplit(self.path)
        if solicitud.path in {"/admin", "/admin/", "/admin/carteles.js", "/admin/qr.svg"}:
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

    def servir_panel(self, solicitud):
        host = self.headers.get("Host", "").partition(":")[0].lower()
        if self.client_address[0] != "127.0.0.1" or host not in {"localhost", "127.0.0.1"}:
            self.send_error(404)
            return None

        if solicitud.path == "/admin/carteles.js":
            return self.responder_panel(200, "text/javascript", SCRIPT_PANEL)
        if solicitud.path != "/admin/qr.svg":
            return self.responder_panel(200, "text/html", PAGINA_PANEL)

        url = parse_qs(solicitud.query).get("url", [""])[0]
        try:
            imagen = generar_qr(url)
        except ValueError:
            return self.responder_panel(400, "text/plain", "Introduce un enlace web válido y corto.".encode("utf-8"))
        except RuntimeError as error:
            return self.responder_panel(503, "text/plain", str(error).encode("utf-8"))
        return self.responder_panel(200, "image/svg+xml", imagen)

    def responder_panel(self, estado, tipo, contenido):
        self.send_response(estado)
        self.send_header("Content-Type", f"{tipo}; charset=utf-8")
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
