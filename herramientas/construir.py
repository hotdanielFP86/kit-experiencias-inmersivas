#!/usr/bin/env python3
"""Arma el sitio final de un proyecto (motor + datos) y lo empaqueta para publicar.

  python3 herramientas/construir.py ejemplo            -> dist/ejemplo/
  python3 herramientas/construir.py ejemplo --zip      -> también dist/ejemplo.zip (para arrastrar a Netlify)
  python3 herramientas/construir.py ejemplo --servir   -> lo abre en http://localhost:8000 para probar

Antes de armar, revisa proyecto.json: avisa de fotos que no existen, secciones sin id o
destinos de botones que no llevan a ninguna sección.
"""
import argparse, html, http.server, json, functools, re, shutil, sys, zipfile
from pathlib import Path

KIT = Path(__file__).resolve().parent.parent
FUERA = {'fotos_originales', 'fuente_360', 'matterport.json', '.DS_Store'}


def revisar(d, P, IM):
    avisos = []
    ids = [s.get('id') for s in P.get('secciones', [])]
    if None in ids or len(set(ids)) != len(ids):
        avisos.append('Cada sección necesita un "id" único.')

    def existe(b):
        if re.search(r'\.(webp|jpe?g|png|svg|avif|mp4)$', b, re.I):
            return (d / b).exists()
        return b in IM

    def recorre(o, ruta):
        if isinstance(o, dict):
            for k, v in o.items():
                if k in ('img', 'imagen', 'fondo', 'plano', 'poster', 'logo') and isinstance(v, str) and v and not v.startswith('#'):
                    if not existe(v):
                        avisos.append(f'Falta la imagen "{v}" ({ruta}.{k})')
                elif k in ('fotos', 'gal') and isinstance(v, list):
                    for f in v:
                        if not existe(f):
                            avisos.append(f'Falta la imagen "{f}" ({ruta}.{k})')
                else:
                    recorre(v, f'{ruta}.{k}')
        elif isinstance(o, list):
            if len(o) >= 2 and all(isinstance(x, str) for x in o[:2]) and o[1].startswith('#') and not o[1].startswith('#lead'):
                if o[1][1:].split('/')[0] not in ids:
                    avisos.append(f'El botón "{o[0]}" lleva a "{o[1]}", que no es ninguna sección ({ruta})')
            for i, x in enumerate(o):
                recorre(x, f'{ruta}[{i}]')
    recorre(P, 'proyecto')
    for s in P.get('secciones', []):
        if s.get('tipo') == 'personalizador' and not (d / s.get('carpeta', 'pn') / 'capas.json').exists():
            avisos.append(f'La sección "{s["id"]}" necesita pn/capas.json: corre herramientas/capas_360.py')
    return avisos


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('proyecto')
    ap.add_argument('--zip', action='store_true')
    ap.add_argument('--servir', action='store_true')
    ap.add_argument('--puerto', type=int, default=8000)
    a = ap.parse_args()
    d = KIT / 'proyectos' / a.proyecto
    if not (d / 'proyecto.json').exists():
        sys.exit(f'No existe {d / "proyecto.json"}')
    P = json.loads((d / 'proyecto.json').read_text())
    IM = json.loads((d / 'imagenes.json').read_text()) if (d / 'imagenes.json').exists() else {}
    for w in revisar(d, P, IM):
        print('  aviso:', w)
    out = KIT / 'dist' / a.proyecto
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(KIT / 'motor', out)
    for f in d.iterdir():
        if f.name in FUERA:
            continue
        (shutil.copytree if f.is_dir() else shutil.copy2)(f, out / f.name)
    # título, descripción e imagen para compartir (WhatsApp, redes)
    t, desc, url = P.get('titulo_pagina') or P.get('nombre', ''), P.get('descripcion', ''), P.get('url_publica', '').rstrip('/')
    og = P.get('imagen_compartir', '')
    meta = f'<title>{html.escape(t)}</title><meta name="description" content="{html.escape(desc)}">'
    meta += f'<meta property="og:type" content="website"><meta property="og:title" content="{html.escape(t)}"><meta property="og:description" content="{html.escape(desc)}">'
    if og:
        meta += f'<meta property="og:image" content="{html.escape((url + "/" if url else "") + og)}"><meta name="twitter:card" content="summary_large_image">'
    if url:
        meta += f'<meta property="og:url" content="{html.escape(url)}/">'
    if not P.get('indexar', False):
        meta += '<meta name="robots" content="noindex">'
    ix = out / 'index.html'
    ix.write_text(re.sub(r'<!--META-->.*?<!--/META-->', meta, ix.read_text(), flags=re.S))
    # Netlify: datos siempre frescos; imágenes en caché un día
    (out / '_headers').write_text('/*.json\n  Cache-Control: no-cache\n/*.webp\n  Cache-Control: public, max-age=86400\n/pn/*\n  Cache-Control: public, max-age=86400\n')
    tam = sum(f.stat().st_size for f in out.rglob('*') if f.is_file())
    print(f'Sitio armado en {out} ({tam / 1e6:.1f} MB)')
    if a.zip:
        z = KIT / 'dist' / f'{a.proyecto}.zip'
        with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
            for f in sorted(out.rglob('*')):
                if f.is_file():
                    zf.write(f, f.relative_to(out))
        print(f'Zip para Netlify: {z} ({z.stat().st_size / 1e6:.1f} MB)')
    if a.servir:
        print(f'Abriendo en http://localhost:{a.puerto}  (Ctrl+C para cerrar)')
        http.server.ThreadingHTTPServer(('', a.puerto), functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(out))).serve_forever()


if __name__ == '__main__':
    main()
