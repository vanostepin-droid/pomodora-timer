"""Локальный сервер для проверки страницы: свободный порт и никакого кэша.

Запуск: python serve.py <папка проекта>
Первая строка вывода — адрес страницы.
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        # Без этого браузер может взять старый script.js после правок.
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


handler = partial(NoCacheHandler, directory=sys.argv[1] if len(sys.argv) > 1 else '.')
# Порт 0: система сама выдаёт свободный, чтобы не попасть на чужое приложение.
server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
print(f'http://127.0.0.1:{server.server_port}/index.html', flush=True)
server.serve_forever()
