import json
import socket
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PORT = 8766
PAGE = (Path(__file__).parent / 'telefon.html').read_bytes()
TIMEOUT = 0.25

lock = threading.Lock()
players = [{'x': 0, 'y': 0, 'b': 0, 'at': 0.0} for _ in range(2)]


def clamp(v, lo, hi):
    return max(lo, min(hi, v))


def addresses():
    main = None
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('10.255.255.255', 1))
        main = s.getsockname()[0]
        s.close()
    except OSError:
        pass
    others = set()
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            others.add(info[4][0])
    except OSError:
        pass
    others.discard(main)
    return main, sorted(a for a in others if not a.startswith('127.'))


def state():
    now = time.time()
    out = []
    with lock:
        for p in players:
            active = now - p['at'] < TIMEOUT
            out.append({
                'connected': now - p['at'] < 2,
                'active': active,
                'x': p['x'] if active else 0,
                'y': p['y'] if active else 0,
                'b': p['b'] if active else 0
            })
            p['b'] = 0
    return json.dumps({'device': 'ZiuaPad', 'v': 3, 'players': out}, separators=(',', ':'))


class Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.path == '/stream':
            self.send_response(200)
            self.send_header('Content-Type', 'text/event-stream')
            self.send_header('Cache-Control', 'no-cache')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            print('Jocul s-a conectat la server.')
            try:
                while True:
                    self.wfile.write(('data: ' + state() + '\n\n').encode())
                    self.wfile.flush()
                    time.sleep(0.04)
            except OSError:
                print('Jocul s-a deconectat.')
            return
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(PAGE)))
        self.end_headers()
        self.wfile.write(PAGE)

    def do_POST(self):
        length = int(self.headers.get('Content-Length') or 0)
        body = self.rfile.read(min(length, 64)).decode('ascii', 'ignore')
        parts = body.split(',')
        try:
            x, y, b, p = (int(v) for v in parts[:4])
        except ValueError:
            x = None
        if x is not None and p in (1, 2):
            with lock:
                s = players[p - 1]
                if now_new(s):
                    print('Telefonul jucătorului', p, 'trimite date.')
                s['x'] = clamp(x, -1000, 1000)
                s['y'] = clamp(y, -1000, 1000)
                s['b'] = 1 if b or s['b'] else 0
                s['at'] = time.time()
        self.send_response(204)
        self.send_header('Content-Length', '0')
        self.end_headers()


def now_new(s):
    return time.time() - s['at'] > 2


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    server = ThreadingHTTPServer(('0.0.0.0', PORT), Handler)
    server.daemon_threads = True
    print('Serverul de test pentru telefon rulează.')
    main, others = addresses()
    print('Pe telefon, conectat la aceeași rețea Wi-Fi, deschide în Chrome:')
    if main:
        print()
        print('    http://%s:%d' % (main, PORT))
        print()
    if others:
        print('Dacă nu merge, încearcă una dintre:', ', '.join('http://%s:%d' % (a, PORT) for a in others))
    print('Pe laptop, în meniul jocurilor, apasă „Telefon prin Wi-Fi”.')
    print('Oprești serverul cu Ctrl+C.')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
