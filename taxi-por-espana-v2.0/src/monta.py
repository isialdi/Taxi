"""Junta las piezas de src/ en un solo index.html. Uso: python3 src/monta.py"""
from pathlib import Path
S = Path(__file__).resolve().parent
lee = lambda f: (S / f).read_text(encoding='utf-8')
js = "(()=>{'use strict';\n" + lee('mapa.js') + lee('juego.js') + '\n})();'
js = js.replace('//PRUEBA', '')
h = lee('pagina.html').replace('@@PUEBLOS@@', lee('pueblos.txt').strip()).replace('@@JS@@', js)
(S.parent / 'index.html').write_text(h, encoding='utf-8')
