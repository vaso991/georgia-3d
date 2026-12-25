# Runs the 3D city on this computer. Needs Python 3.
import http.server, os, threading, webbrowser
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'site'))
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.txt': 'text/plain'}
    def log_message(self, *a): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 8080), H)
print('Tbilisi in 3D is running at http://localhost:8080  (close this window to stop)')
if not os.environ.get('NO_BROWSER'): threading.Timer(1, webbrowser.open, ['http://localhost:8080']).start()
s.serve_forever()
