"""Sirve la demo estática para pruebas locales."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


RAIZ = Path(__file__).resolve().parent
EXTENSIONES_PUBLICAS = {
    "datos": {".js"},
    "web": {".css", ".js"},
    "recursos": {".svg", ".webp"},
    "docs": {".webp"},
}


class ArchivosPublicos(SimpleHTTPRequestHandler):
    def send_head(self):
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
        if args.lan:
            print(f"Desde el móvil usa la IP local del ordenador y el puerto {servidor.server_port}.")
        try:
            servidor.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
