"""Junta las piezas de src/ en un solo index.html. Uso: python3 src/monta.py"""
import sys
from pathlib import Path
S = Path(__file__).resolve().parent
lee = lambda f: (S / f).read_text(encoding='utf-8')
js = "(()=>{'use strict';\n" + lee('mapa.js') + lee('juego.js') + '\n})();'
ensayo = sys.argv[1:2]
js = js.replace('//PRUEBA', Path(ensayo[0]).read_text() if ensayo else '')
h = lee('pagina.html').replace('@@PUEBLOS@@', lee('pueblos.txt').strip()).replace('@@JS@@', js)
(Path('/tmp/prueba.html') if ensayo else S.parent / 'index.html').write_text(h, encoding='utf-8')
