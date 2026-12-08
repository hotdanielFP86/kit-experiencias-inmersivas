#!/usr/bin/env python3
"""Convierte renders 360° completos en las capas del personalizador.

El artista 3D (o la IA de render) entrega, por cada vista y cada hora del día:
  - un render BASE, con la primera opción de cada categoría, y
  - un render por cada opción alternativa, donde SOLO cambia esa categoría.

Estructura de entrada (equirectangulares 2:1, mismo encuadre y cámara en todos):

  proyectos/<p>/fuente_360/
    dia/                      <- obligatorio; las máscaras se calculan aquí
      sala.jpg                <- base de la vista "sala"
      sala__sofa__b.jpg       <- sala con el sofá "b" (todo lo demás igual)
      sala__piso__c.jpg
      recamara.jpg
      ...
    pm/  am/  no/             <- opcionales: mismas imágenes con otra luz
    muestras/                 <- opcional: sofa-a.jpg, piso-b.jpg… (miniaturas de los botones)

Salida en proyectos/<p>/pn/:
  sala-2048.webp, sala-4096.webp, sala_pm-4096.webp …             (bases)
  sala_sofa_b-4096.webp, sala_sofa_b_pm-4096.webp …              (capas con transparencia, recortadas)
  sw-sofa-a.webp …                                               (miniaturas)
  capas.json                                                     (rectángulos que lee el motor)

Cómo se hace cada capa (lecciones del proyecto piloto):
  1. La máscara es la diferencia entre la opción y la base, calculada con la luz de día
     y reutilizada en las demás horas: de noche hay poco contraste y la máscara saldría a parches.
  2. La transparencia solo cubre lo que cambió: así un mueble nuevo no arrastra el piso de la base
     y se puede combinar con cualquier piso.
  3. El borde se suaviza hacia adentro (no hacia afuera), para que no aparezcan líneas oscuras
     ("cortes") alrededor de la capa.
  4. Ninguna imagen recibe blur ni retoque: solo se recorta y se reduce de tamaño.

Uso:
  python3 herramientas/capas_360.py proyectos/mi-proyecto --tamanos 2048,4096
Opciones:
  --umbral 10      diferencia mínima (0-255) para considerar que un píxel cambió
  --calidad 88     calidad webp
"""
import argparse, json, re, sys
from pathlib import Path
import numpy as np
import cv2

EXT = ('.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff')
PAT = re.compile(r'^(?P<v>[a-z0-9-]+?)(?:__(?P<c>[a-zA-Z0-9-]+)__(?P<o>[a-z0-9-]+))?$')


def leer(p):
    im = cv2.imread(str(p), cv2.IMREAD_COLOR)
    if im is None:
        sys.exit(f'No se pudo leer {p}')
    return im


def guardar(p, im, calidad, alfa=None):
    if alfa is not None:
        im = np.dstack([im, alfa])
    cv2.imwrite(str(p), im, [cv2.IMWRITE_WEBP_QUALITY, calidad])


def mascara(base, opc, umbral):
    """Dónde cambió la imagen: diferencia por canal, sin ruido de compresión, huecos cerrados."""
    d = cv2.absdiff(cv2.GaussianBlur(base, (3, 3), 0), cv2.GaussianBlur(opc, (3, 3), 0)).max(axis=2)
    crudo = (d > umbral).astype(np.uint8)
    k = max(3, base.shape[1] // 1024)
    m = cv2.morphologyEx(crudo, cv2.MORPH_OPEN, np.ones((k, k), np.uint8))       # quita ruido suelto
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((k * 3, k * 3), np.uint8))  # tapa huecos dentro del objeto
    # nunca más de 1 px fuera de lo que realmente cambió: si la máscara se extiende al piso,
    # la capa arrastra el piso de la base y se ve una franja al elegir otro piso
    return m & cv2.dilate(crudo, np.ones((3, 3), np.uint8))


def alfa_suave(m):
    """Borde suave HACIA ADENTRO: el exterior queda en 0, así no hay halo oscuro."""
    k = max(2, m.shape[1] // 1400)
    dist = cv2.distanceTransform(m, cv2.DIST_L2, 5)
    return np.clip(dist / k, 0, 1)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('proyecto')
    ap.add_argument('--tamanos', default='2048,4096')
    ap.add_argument('--umbral', type=int, default=10)
    ap.add_argument('--calidad', type=int, default=88)
    a = ap.parse_args()
    raiz = Path(a.proyecto)
    fu, out = raiz / 'fuente_360', raiz / 'pn'
    if not (fu / 'dia').is_dir():
        sys.exit(f'Falta {fu / "dia"} con los renders de día.')
    out.mkdir(exist_ok=True)
    amb = ['dia'] + sorted(p.name for p in fu.iterdir() if p.is_dir() and p.name not in ('dia', 'muestras'))
    # inventario de vistas y opciones
    vistas = {}
    for f in sorted((fu / 'dia').iterdir()):
        if f.suffix.lower() not in EXT:
            continue
        m = PAT.match(f.stem)
        if not m:
            print('  se ignora', f.name, '(nombre: vista.jpg o vista__categoria__opcion.jpg)')
            continue
        v = vistas.setdefault(m['v'], {'base': None, 'opc': {}})
        if m['c']:
            v['opc'][(m['c'], m['o'])] = f.name
        else:
            v['base'] = f.name
    for k, v in vistas.items():
        if not v['base']:
            sys.exit(f'La vista "{k}" no tiene render base ({k}.jpg en dia/).')
    W0 = leer(fu / 'dia' / vistas[next(iter(vistas))]['base']).shape[1]
    tams = [z for z in sorted(int(x) for x in a.tamanos.split(',')) if z <= W0] or [W0]
    man = {'tamanos': tams, 'ambientes': {m: {} for m in amb}}
    rects = {}  # (vista, cat, opc) -> (x0,y0,x1,y1, alfa recortada)
    for k, v in vistas.items():
        base_d = leer(fu / 'dia' / v['base'])
        H, W = base_d.shape[:2]
        if W != 2 * H:
            print(f'  aviso: {v["base"]} no es 2:1 ({W}x{H})')
        for (cat, o), fn in v['opc'].items():
            m = mascara(base_d, leer(fu / 'dia' / fn), a.umbral)
            ys, xs = np.nonzero(m)
            if not len(xs):
                print(f'  aviso: {fn} es igual a la base; se omite')
                continue
            pad = max(4, W // 512)
            x0, x1 = max(0, xs.min() - pad), min(W, xs.max() + pad + 1)
            y0, y1 = max(0, ys.min() - pad), min(H, ys.max() + pad + 1)
            rects[(k, cat, o)] = (x0, y0, x1, y1, alfa_suave(m)[y0:y1, x0:x1])
            print(f'  {k} · {cat} {o}: {x1 - x0}x{y1 - y0} px ({(x1 - x0) * (y1 - y0) / W / H:.0%} de la vista)')
    for mood in amb:
        M = '' if mood == 'dia' else '_' + mood
        for k, v in vistas.items():
            pb = fu / mood / v['base']
            if not pb.exists():
                print(f'  aviso: falta {mood}/{v["base"]}; esa hora usará las imágenes de día')
                continue
            base = leer(pb)
            H, W = base.shape[:2]
            capas = man['ambientes'][mood].setdefault(k, {})
            for z in tams:
                guardar(out / f'{k}{M}-{z}.webp', cv2.resize(base, (z, z // 2), interpolation=cv2.INTER_AREA) if z != W else base, a.calidad)
            cats = {}
            for (kk, cat, o), (x0, y0, x1, y1, al) in rects.items():
                if kk != k:
                    continue
                cats.setdefault(cat, set()).add(o)
                po = fu / mood / v['opc'][(cat, o)]
                if not po.exists():
                    print(f'  aviso: falta {mood}/{po.name}')
                    continue
                rec = leer(po)[y0:y1, x0:x1]
                for z in tams:
                    s = z / W
                    w, h = max(1, round((x1 - x0) * s)), max(1, round((y1 - y0) * s))
                    r = cv2.resize(rec, (w, h), interpolation=cv2.INTER_AREA) if s != 1 else rec
                    al_z = cv2.resize(al, (w, h), interpolation=cv2.INTER_AREA) if s != 1 else al
                    guardar(out / f'{k}_{cat}_{o}{M}-{z}.webp', r, a.calidad, (al_z * 255).round().astype(np.uint8))
                capas.setdefault(cat, {})[o] = {'x': round(x0 / W, 5), 'y': round(y0 / H, 5), 'w': round((x1 - x0) / W, 5), 'h': round((y1 - y0) / H, 5)}
            for cat in cats:
                capas[cat].setdefault('a', None)   # la primera opción ya está en la base
    # miniaturas de los botones: primero las de muestras/, si faltan se recortan del render
    hechas = set()
    for f in sorted((fu / 'muestras').glob('*')) if (fu / 'muestras').is_dir() else []:
        if f.suffix.lower() in EXT:
            im = leer(f)
            h, w = im.shape[:2]
            s = 320 / w
            guardar(out / f'sw-{f.stem}.webp', cv2.resize(im, (320, max(1, round(h * s))), interpolation=cv2.INTER_AREA), 85)
            hechas.add(f.stem)
    for (k, cat, o), (x0, y0, x1, y1, al) in rects.items():
        for opt, src in ((o, fu / 'dia' / vistas[k]['opc'][(cat, o)]), ('a', fu / 'dia' / vistas[k]['base'])):
            nm = f'{cat}-{opt}'
            if nm in hechas:
                continue
            im = leer(src)[y0:y1, x0:x1]
            ys, xs = np.nonzero(al > .9)
            if len(xs):   # recorte centrado en la zona que cambia
                cx, cy = int(xs.mean()), int(ys.mean())
                hw = max(24, min(im.shape[1], im.shape[0] * 2) // 4)
                im = im[max(0, cy - hw // 2):cy + hw // 2, max(0, cx - hw):cx + hw]
            if im.size:
                guardar(out / f'sw-{nm}.webp', cv2.resize(im, (320, 120), interpolation=cv2.INTER_AREA), 85)
                hechas.add(nm)
    (out / 'capas.json').write_text(json.dumps(man, ensure_ascii=False, indent=1))
    print(f'\nListo: {len(vistas)} vistas, {len(rects)} capas, horas: {", ".join(amb)} · tamaños {tams}')
    print('Ahora agrega en proyecto.json las vistas, categorías y opciones con estos mismos nombres.')


if __name__ == '__main__':
    main()
