#!/usr/bin/env python3
"""Prepara las fotos de un proyecto para la web, sin blur ni retoque.

Toma cada foto original (jpg, png, webp, tif) y genera versiones .webp en varios anchos
(800, 1600, 2400 y 3840 px, nunca más grande que la original), más el índice imagenes.json
que el motor usa para elegir la versión correcta según la pantalla.

Uso:
  python3 herramientas/fotos.py proyectos/mi-proyecto
      lee   proyectos/mi-proyecto/fotos_originales/**
      deja  proyectos/mi-proyecto/img/<nombre>-<ancho>.webp  y  proyectos/mi-proyecto/imagenes.json

Opciones:
  --anchos 800,1600,3840   anchos a generar
  --calidad 90             calidad webp (90 = casi sin pérdida visible)
  --forzar                 vuelve a generar aunque ya existan

En proyecto.json una foto se nombra sin tamaño ni extensión: "img/alberca".
Las subcarpetas se respetan: fotos_originales/amenidades/gym.jpg -> "img/amenidades/gym".
"""
import argparse, json, sys
from pathlib import Path
from PIL import Image, ImageOps

EXT = {'.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff'}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('proyecto')
    ap.add_argument('--anchos', default='800,1600,2400,3840')
    ap.add_argument('--calidad', type=int, default=90)
    ap.add_argument('--forzar', action='store_true')
    a = ap.parse_args()
    raiz = Path(a.proyecto)
    src, dst = raiz / 'fotos_originales', raiz / 'img'
    if not src.is_dir():
        sys.exit(f'No existe {src}. Pon ahí las fotos originales.')
    anchos = sorted(int(x) for x in a.anchos.split(','))
    idx_p = raiz / 'imagenes.json'
    idx = json.loads(idx_p.read_text()) if idx_p.exists() else {}
    n = 0
    for f in sorted(p for p in src.rglob('*') if p.suffix.lower() in EXT):
        rel = f.relative_to(src).with_suffix('')
        base = 'img/' + rel.as_posix()
        im = ImageOps.exif_transpose(Image.open(f))
        alfa = im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info)
        im = im.convert('RGBA' if alfa else 'RGB')
        W, H = im.size
        ws = [w for w in anchos if w < W] + [min(W, anchos[-1])]
        ws = sorted(set(ws))
        (dst / rel.parent).mkdir(parents=True, exist_ok=True)
        for w in ws:
            out = dst / f'{rel.as_posix()}-{w}.webp'
            if out.exists() and not a.forzar and out.stat().st_mtime > f.stat().st_mtime:
                continue
            h = round(H * w / W)
            r = im if w == W else im.resize((w, h), Image.LANCZOS)   # solo reducción de tamaño, sin filtros
            r.save(out, 'WEBP', quality=a.calidad, method=6, alpha_quality=100)
        idx[base] = {'w': ws, 'ancho': W, 'alto': H}
        n += 1
        print(f'{base}  {W}x{H}  ->  {", ".join(map(str, ws))}')
    idx_p.write_text(json.dumps(dict(sorted(idx.items())), ensure_ascii=False, indent=1))
    print(f'\n{n} fotos listas · índice en {idx_p}')


if __name__ == '__main__':
    main()
