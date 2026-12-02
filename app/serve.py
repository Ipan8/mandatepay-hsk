#!/usr/bin/env python3
"""Serve MandatePay UI + proxy /api/* -> Agent API (localhost:3100).

Why a proxy: the Agent API (agent/src/server.ts) sends no CORS headers, so a
browser page served from any other origin cannot POST /mandate or /pay to it.
Serving the UI from this same origin keeps the full demo flow working in the
browser. Reads (balances/mandates/receipts) go direct to HSK testnet RPC
(CORS: Access-Control-Allow-Origin: *), so they work even without the API.

Usage: python3 serve.py [port]   (default 8080)
"""
import http.server, json, os, sys, urllib.request

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
API = os.environ.get("MANDATEPAY_API", "http://localhost:3100")
HERE = os.path.dirname(os.path.abspath(__file__))


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=HERE, **kw)

    def _proxy(self):
        body = self.rfile.read(int(self.headers.get("Content-Length") or 0))
        req = urllib.request.Request(API + self.path, data=body or None,
                                     method=self.command,
                                     headers={"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                data = r.read()
                self.send_response(r.status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
        except urllib.error.HTTPError as e:
            data = e.read()
            self.send_response(e.code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        except Exception as e:
            data = json.dumps({"error": f"proxy ke Agent API gagal: {e}"}).encode()
            self.send_response(502)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

    def do_GET(self):
        if self.path.startswith("/api/"):
            self.path = self.path[4:]
            return self._proxy()
        return super().do_GET()

    def do_POST(self):
        if self.path.startswith("/api/"):
            self.path = self.path[4:]
            return self._proxy()
        self.send_error(404)

    def log_message(self, fmt, *args):
        sys.stderr.write("[serve] " + fmt % args + "\n")


if __name__ == "__main__":
    print(f"MandatePay UI: http://localhost:{PORT}/  (API proxy -> {API})")
    http.server.ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
