"""A small local web server for trying the game: python tests/serve.py [port]. Then open http://localhost:8820"""
import functools, http.server, os, sys

TYPES = {".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".webmanifest": "application/manifest+json"}


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, **TYPES}

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, form, *args):
        if len(args) > 1 and str(args[1]).startswith(("4", "5")):
            super().log_message(form, *args)


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128                     # a browser asks for many files at once


if __name__ == "__main__":
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8820
    Server(("127.0.0.1", port), functools.partial(Handler, directory=root)).serve_forever()
