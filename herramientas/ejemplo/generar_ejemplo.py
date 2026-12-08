#!/usr/bin/env python3
"""Genera el material del proyecto de ejemplo: ilustraciones neutras (no son de ningún cliente)
y un departamento 360° renderizado por código, con opciones de piso y muebles en 4 horas del día.

  python3 herramientas/ejemplo/generar_ejemplo.py
  python3 herramientas/fotos.py proyectos/ejemplo
  python3 herramientas/capas_360.py proyectos/ejemplo --tamanos 2048,4096

Sirve para probar el kit de punta a punta sin material real.
"""
import math, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

KIT = Path(__file__).resolve().parents[2]
D = KIT / 'proyectos' / 'ejemplo'
FO, F360 = D / 'fotos_originales', D / 'fuente_360'
rng = np.random.default_rng(7)


def fuente(t):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/System/Library/Fonts/Helvetica.ttc', 'C:/Windows/Fonts/arial.ttf'):
        try:
            return ImageFont.truetype(f, t)
        except OSError:
            pass
    return ImageFont.load_default()


def degradado(w, h, arriba, abajo):
    t = np.linspace(0, 1, h)[:, None, None]
    return (np.array(arriba)[None, None] * (1 - t) + np.array(abajo)[None, None] * t).repeat(w, 1)


def etiqueta(im, txt):
    d = ImageDraw.Draw(im)
    f, f2 = fuente(max(18, im.width // 40)), fuente(max(12, im.width // 90))
    # al centro, para no chocar con los textos que el motor pone abajo a la izquierda
    d.text((im.width / 2, im.height * .42), txt, font=f, fill=(255, 255, 255), anchor='mm')
    d.text((im.width / 2, im.height * .42 + f.size * 1.2), 'IMAGEN DE EJEMPLO', font=f2, fill=(255, 255, 255), anchor='mm')
    return im


def ilustracion(nombre, w, h, tono, motivo):
    """Foto de relleno: degradado de color con formas suaves y el nombre del espacio."""
    a = np.array(tono, float)
    im = degradado(w, h, a * 1.15 + 20, a * .45)
    yy, xx = np.mgrid[0:h, 0:w] / max(w, h)
    for _ in range(6):
        cx, cy, r = rng.uniform(0, w / max(w, h)), rng.uniform(0, h / max(w, h)), rng.uniform(.08, .35)
        m = np.exp(-((xx - cx) ** 2 + (yy - cy) ** 2) / r ** 2)[..., None]
        im = im * (1 - .35 * m) + (a * 1.6 + 40) * .35 * m
    im = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im, 'RGBA')
    if motivo == 'agua':
        for i in range(14):
            y = h * (.55 + i * .03)
            d.line([(0, y), (w, y + rng.uniform(-8, 8))], fill=(255, 255, 255, 40), width=max(2, h // 200))
    elif motivo == 'arcos':
        for i in range(5):
            x = w * (.1 + i * .2)
            d.rounded_rectangle([x, h * .25, x + w * .14, h * .8], radius=w * .07, outline=(255, 255, 255, 70), width=max(2, w // 300))
    elif motivo == 'arboles':
        for i in range(18):
            x, s = rng.uniform(0, w), rng.uniform(.06, .16) * h
            d.ellipse([x - s, h * .6 - s * 1.6, x + s, h * .6 + s * .2], fill=(20, 60 + int(rng.uniform(0, 40)), 35, 150))
    elif motivo == 'lineas':
        for i in range(10):
            d.line([(w * i / 10, h), (w * .5, h * .35)], fill=(255, 255, 255, 30), width=max(2, w // 400))
    return etiqueta(im, nombre)


def torres(w=1600, h=2000):
    """Dos torres en perspectiva: la A terminada (ventanas encendidas) y la B por construir."""
    im = Image.fromarray(degradado(w, h, (32, 44, 70), (196, 140, 110)).astype(np.uint8))
    d = ImageDraw.Draw(im, 'RGBA')
    for i in range(40):   # ciudad al fondo
        x, bw, bh = rng.uniform(0, w), rng.uniform(40, 120), rng.uniform(80, 320)
        d.rectangle([x, h * .86 - bh, x + bw, h], fill=(40, 40, 52, 220))
    G = {
        'A': {'x': [330, 640, 800], 'arriba': [330, 290, 350], 'abajo': [1780, 1800, 1770], 'pisos': 30, 'luz': True},
        'B': {'x': [930, 1150, 1260], 'arriba': [520, 500, 540], 'abajo': [1760, 1775, 1750], 'pisos': 24, 'luz': False},
    }
    for k, g in G.items():
        X, T, B, N = g['x'], g['arriba'], g['abajo'], g['pisos']
        y = lambda j, t: B[j] + (T[j] - B[j]) * t
        caras = [((X[0], y(0, 0)), (X[1], y(1, 0)), (X[1], y(1, 1)), (X[0], y(0, 1))), ((X[1], y(1, 0)), (X[2], y(2, 0)), (X[2], y(2, 1)), (X[1], y(1, 1)))]
        d.polygon(caras[0], fill=(178, 182, 188) if g['luz'] else (120, 128, 140))
        d.polygon(caras[1], fill=(140, 146, 156) if g['luz'] else (98, 106, 120))
        for n in range(N):   # losas y ventanas
            t0, t1 = n / N, (n + 1) / N
            for j in (0, 1):
                xa, xb = X[j], X[j + 1]
                for c in range(6 if j == 0 else 3):
                    u0, u1 = (c + .12) / (6 if j == 0 else 3), (c + .88) / (6 if j == 0 else 3)
                    pa = lambda u, t: (xa + (xb - xa) * u, y(j, t) + (y(j + 1, t) - y(j, t)) * u)
                    lit = g['luz'] and rng.random() < .55
                    col = (255, 214, 150, 230) if lit else ((40, 56, 80, 235) if g['luz'] else (70, 84, 104, 200))
                    d.polygon([pa(u0, t0 + .02), pa(u1, t0 + .02), pa(u1, t1 - .18), pa(u0, t1 - .18)], fill=col)
        if not g['luz']:   # grúa de obra
            d.line([(X[1] + 40, y(1, 1) - 200), (X[1] + 40, y(1, 1) + 300)], fill=(230, 180, 60), width=8)
            d.line([(X[1] - 180, y(1, 1) - 190), (X[1] + 260, y(1, 1) - 190)], fill=(230, 180, 60), width=8)
    d.rectangle([0, h * .9, w, h], fill=(36, 48, 40))
    return im, G


def paisaje(w, h, noche=False):
    sky = degradado(w, h, (70, 120, 180), (230, 200, 170)) if not noche else degradado(w, h, (8, 12, 28), (40, 40, 70))
    im = Image.fromarray(sky.astype(np.uint8))
    d = ImageDraw.Draw(im, 'RGBA')
    for capa, (col, base, amp) in enumerate([((90, 110, 130, 255), .55, .08), ((60, 85, 70, 255), .68, .06), ((34, 60, 44, 255), .8, .05)]):
        xs = np.linspace(0, w, 200)
        ys = h * (base + amp * np.sin(xs / w * 6 + capa) + amp * .5 * np.sin(xs / w * 17 + capa * 2))
        d.polygon([(0, h)] + list(zip(xs, ys)) + [(w, h)], fill=col)
    for i in range(160):   # ciudad
        x, bw, bh = rng.uniform(0, w), rng.uniform(10, 50), rng.uniform(20, 140)
        d.rectangle([x, h * .78 - bh, x + bw, h * .8], fill=(70, 74, 86, 255))
    return etiqueta(im, 'Vista desde un nivel alto')


def aerea(w=3000, h=1700):
    im = Image.fromarray(degradado(w, h, (66, 96, 62), (52, 80, 50)).astype(np.uint8))
    d = ImageDraw.Draw(im, 'RGBA')
    for i in range(300):
        x, y, r = rng.uniform(0, w), rng.uniform(0, h), rng.uniform(15, 45)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(30, 70 + int(rng.uniform(0, 40)), 36, 200))
    d.rectangle([0, h * .44, w, h * .52], fill=(120, 120, 120))              # calle
    d.rectangle([w * .30, h * .12, w * .46, h * .38], fill=(205, 205, 210))  # torre A
    d.rectangle([w * .62, h * .06, w * .76, h * .30], fill=(150, 120, 90))   # obra torre B
    d.rectangle([w * .50, h * .58, w * .62, h * .70], fill=(90, 170, 200))   # alberca
    d.rectangle([w * .14, h * .60, w * .26, h * .82], outline=(240, 240, 240), width=6, fill=(70, 120, 160))  # cancha
    return etiqueta(im, 'Vista aérea'), {'torreA': (38, 25), 'obraB': (69, 18), 'alberca': (56, 64), 'cancha': (20, 71)}


# ---------------- departamento 360° por trazado de rayos (numpy) ----------------
PISOS = {
    'a': lambda x, z: roble(x, z),
    'b': lambda x, z: marmol(x, z),
    'c': lambda x, z: porcelanato(x, z),
}


def h2(a, b):
    return np.modf(np.sin(a * 12.9898 + b * 78.233) * 43758.5453)[0] % 1


def roble(x, z):
    tabla = np.floor(z / .18)
    tono = .82 + .18 * h2(tabla, np.floor((x + tabla * .37) / 1.2))
    veta = .04 * np.sin(x * 40 + np.sin(z * 9) * 2)
    c = np.stack([np.full_like(x, 176.), np.full_like(x, 132.), np.full_like(x, 90.)], -1) * (tono + veta)[..., None]
    gap = (np.abs((z / .18) % 1 - .0) < .03) | (np.abs(((x + tabla * .37) / 1.2) % 1) < .006)
    c[gap] *= .55
    return c


def marmol(x, z):
    v = np.sin(x * 3 + np.sin(z * 2.3) * 3 + np.sin((x + z) * 7) * .6)
    c = np.full(x.shape + (3,), 228.) - (np.abs(v) < .05)[..., None] * 40 - (np.abs(v) < .15)[..., None] * 10
    c[..., 2] += 6
    jun = (np.abs((x / .9) % 1) < .006) | (np.abs((z / .9) % 1) < .006)
    c[jun] *= .85
    return c


def porcelanato(x, z):
    c = np.full(x.shape + (3,), 64.) + 8 * h2(np.floor(x / .6), np.floor(z / .6))[..., None]
    jun = (np.abs((x / .6) % 1) < .008) | (np.abs((z / .6) % 1) < .008)
    c[jun] = 40
    return c


HORAS = {   # cielo arriba, cielo abajo, color de la luz, intensidad, luz artificial
    'dia': ((120, 170, 225), (225, 232, 240), (1.0, 1.0, 1.0), 1.0, 0.0),
    'am': ((150, 140, 190), (250, 200, 170), (1.08, .97, .9), .8, 0.1),
    'pm': ((90, 80, 140), (250, 150, 90), (1.15, .92, .75), .72, 0.25),
    'no': ((10, 14, 30), (30, 34, 60), (.55, .6, .8), .18, 1.0),
}
MUEBLES = {  # caja = (x0,x1, y0,y1, z0,z1), color
    'sofa': {'a': ((105, 108, 112), 0.85), 'b': ((52, 96, 78), 1.0), 'c': ((150, 88, 50), 0.85)},
    'cama': {'a': ((236, 232, 224), 1.1), 'b': ((120, 82, 52), 1.35)},
}


def cajas(vista, sel):
    if vista == 'sala':
        col, alto = MUEBLES['sofa'][sel.get('sofa', 'a')]
        return [((-1.2, 1.2, 0, .45, 1.2, 2.1), col), ((-1.2, 1.2, .45, alto, 1.85, 2.15), col),
                ((-1.35, -1.15, 0, .65, 1.2, 2.15), col), ((1.15, 1.35, 0, .65, 1.2, 2.15), col),
                ((-.6, .6, 0, .38, .1, .7), (70, 56, 44))]                       # mesa de centro
    col, alto = MUEBLES['cama'][sel.get('cama', 'a')]
    return [((-1.0, 1.0, 0, .55, .1, 2.2), (236, 232, 224)), ((-1.05, 1.05, 0, alto, 2.2, 2.32), col),
            ((-1.6, -1.15, 0, .5, 1.75, 2.2), (90, 70, 54)), ((1.15, 1.6, 0, .5, 1.75, 2.2), (90, 70, 54))]


def render(vista, sel, hora, W=4096, ss=2):
    X, Y, Z = 3.0, 2.7, 2.5          # medio ancho, alto, medio fondo del cuarto
    cam = np.array([0, 1.45, -.4 if vista == 'sala' else -.9])
    cielo_a, cielo_b, luz, I, art = HORAS[hora]
    H = W // 2
    out = np.zeros((H, W, 3), np.float32)
    piso = PISOS[sel.get('piso', 'a')]
    BX = cajas(vista, sel)
    filas = 64
    for r0 in range(0, H, filas):
        hh = min(filas, H - r0)
        v = (np.arange(r0 * ss, (r0 + hh) * ss) + .5) / (H * ss)
        u = (np.arange(W * ss) + .5) / (W * ss)
        lon, lat = (u[None, :] - .5) * 2 * np.pi, (.5 - v[:, None]) * np.pi
        dx, dy, dz = np.sin(lon) * np.cos(lat), np.sin(lat) * np.ones_like(lon), -np.cos(lon) * np.cos(lat)
        big = 1e9
        def plano(c, d, lim):
            with np.errstate(divide='ignore', invalid='ignore'):
                t = (lim - c) / d
            return np.where(t > 1e-4, t, big)
        ts = [plano(cam[1], dy, 0), plano(cam[1], dy, Y), plano(cam[0], dx, -X), plano(cam[0], dx, X), plano(cam[2], dz, -Z), plano(cam[2], dz, Z)]
        T = np.min(ts, 0)
        idx = np.argmin(ts, 0)            # 0 piso 1 techo 2..5 muros
        objid = np.full(T.shape, -1)
        for i, ((x0, x1, y0, y1, z0, z1), _) in enumerate(BX):
            with np.errstate(divide='ignore', invalid='ignore'):
                tx0, tx1 = (x0 - cam[0]) / dx, (x1 - cam[0]) / dx
                ty0, ty1 = (y0 - cam[1]) / dy, (y1 - cam[1]) / dy
                tz0, tz1 = (z0 - cam[2]) / dz, (z1 - cam[2]) / dz
            tn = np.maximum.reduce([np.minimum(tx0, tx1), np.minimum(ty0, ty1), np.minimum(tz0, tz1)])
            tf = np.minimum.reduce([np.maximum(tx0, tx1), np.maximum(ty0, ty1), np.maximum(tz0, tz1)])
            hit = (tn <= tf) & (tn > 1e-4) & (tn < T)
            T = np.where(hit, tn, T); objid = np.where(hit, i, objid)
        px, py, pz = cam[0] + dx * T, cam[1] + dy * T, cam[2] + dz * T
        col = np.zeros(T.shape + (3,), np.float32)
        nrm = np.zeros(T.shape + (3,), np.float32)
        muro = np.array([236, 230, 220], np.float32)
        # piso
        m = (idx == 0) & (objid < 0); col[m] = piso(px[m], pz[m]); nrm[m] = (0, 1, 0)
        m = (idx == 1) & (objid < 0); col[m] = (246, 244, 240); nrm[m] = (0, -1, 0)
        for k, n in ((2, (1, 0, 0)), (3, (-1, 0, 0)), (4, (0, 0, 1)), (5, (0, 0, -1))):
            m = (idx == k) & (objid < 0); col[m] = muro; nrm[m] = n
        # ventanal en el muro z=-Z
        ven = (idx == 4) & (objid < 0) & (np.abs(px) < 2.2) & (py > .25) & (py < 2.45)
        t = np.clip((py - .25) / 2.2, 0, 1)[..., None]
        cielo = np.array(cielo_b) * (1 - t) + np.array(cielo_a) * t
        if hora == 'no':
            luces = (h2(np.floor(px[..., None] * 40), np.floor(py[..., None] * 30)) > .93) & (t < .35)
            cielo = np.where(luces, (255, 210, 140), cielo)
        col[ven] = cielo[ven]
        marco = (idx == 4) & (objid < 0) & (((np.abs(np.abs(px) - 2.2) < .04) & (py > .25) & (py < 2.45)) | ((np.abs(py - .25) < .04) | (np.abs(py - 2.45) < .04)) & (np.abs(px) < 2.24) | (np.abs(px) < .03) & (py > .25) & (py < 2.45))
        col[marco] = (60, 60, 64)
        # puerta color arena en el muro x=+X
        pu = (idx == 3) & (objid < 0) & (pz > .6) & (pz < 1.55) & (py < 2.2)
        col[pu] = (214, 192, 156)
        mp = (idx == 3) & (objid < 0) & (((np.abs(pz - .6) < .04) | (np.abs(pz - 1.55) < .04)) & (py < 2.24) | (np.abs(py - 2.22) < .03) & (pz > .56) & (pz < 1.59))
        col[mp] = (196, 172, 134)
        # zoclo
        col[(idx >= 2) & (objid < 0) & (py < .08) & ~pu] *= .8
        # muebles
        for i, ((x0, x1, y0, y1, z0, z1), c) in enumerate(BX):
            m = objid == i
            if not m.any():
                continue
            e = 1e-3
            n = np.zeros((m.sum(), 3), np.float32)
            n[np.abs(px[m] - x0) < e, 0] = -1; n[np.abs(px[m] - x1) < e, 0] = 1
            n[np.abs(py[m] - y1) < e, 1] = 1; n[np.abs(pz[m] - z0) < e, 2] = -1; n[np.abs(pz[m] - z1) < e, 2] = 1
            col[m] = c; nrm[m] = n
        # luz: ventana (desde -z) + ambiente + oclusión en esquinas + sombra de contacto de los muebles
        L = np.array([0, .45, -1.0]); L /= np.linalg.norm(L)
        lam = np.clip(nrm @ L, 0, 1)
        dist_v = np.sqrt((pz + Z) ** 2 * .6 + (py - 1.3) ** 2 * .3)
        luzv = I * (.55 + .5 * lam) * np.exp(-dist_v / 10)
        ao = 1 - .28 * np.exp(-np.minimum.reduce([py, Y - py, X - np.abs(px), Z - np.abs(pz)]) / .22)
        somb = np.ones_like(T)
        for (x0, x1, y0, y1, z0, z1), _ in BX:
            dxm = np.maximum.reduce([x0 - px, px - x1, np.zeros_like(px)])
            dzm = np.maximum.reduce([z0 - pz, pz - z1, np.zeros_like(pz)])
            somb *= 1 - .45 * np.exp(-np.hypot(dxm, dzm) / .18) * (py < .02)
        artif = art * (.55 + .45 * np.exp(-(px ** 2 + (pz - .8) ** 2) / 6))
        lz = (luzv[..., None] * np.array(luz) + artif[..., None] * np.array([1.0, .78, .52]) + .34 * I + .1) * (ao * somb)[..., None]
        sh = col * lz
        sh[ven] = col[ven] * (1 if hora != 'no' else 1)
        img = sh.reshape(hh, ss, W, ss, 3).mean((1, 3))
        out[r0:r0 + hh] = img
    out = np.clip(out, 0, 255) ** (1 / 1.0)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def main(solo_fotos=False):
    for p in (FO / 'amenidades', FO / 'entorno', FO / 'interiores', F360 / 'dia'):
        p.mkdir(parents=True, exist_ok=True)
    im, G = torres()
    im.save(FO / 'conjunto.jpg', quality=92)
    print('geometría de las torres:', G)
    AM = [('Alberca', (40, 110, 150), 'agua'), ('Gimnasio', (90, 90, 100), 'lineas'), ('Lobby', (140, 110, 80), 'arcos'),
          ('Salón de eventos', (120, 80, 70), 'arcos'), ('Jardín', (60, 120, 70), 'arboles'), ('Terraza', (150, 120, 90), 'lineas'),
          ('Juegos infantiles', (160, 120, 60), 'arboles'), ('Cancha de pádel', (50, 100, 140), 'lineas'), ('Coworking', (80, 90, 110), 'arcos')]
    for i, (n, c, m) in enumerate(AM):
        ilustracion(n, 1800, 1200 if i % 3 else 1500, c, m).save(FO / 'amenidades' / f'am{i + 1}.jpg', quality=92)
    ilustracion('Parque privado', 2400, 1350, (50, 110, 70), 'arboles').save(FO / 'entorno' / 'parque.jpg', quality=92)
    ilustracion('Plaza', 1800, 1200, (130, 110, 90), 'lineas').save(FO / 'entorno' / 'plaza.jpg', quality=92)
    ilustracion('Andador', 1800, 1200, (70, 100, 80), 'arboles').save(FO / 'entorno' / 'andador.jpg', quality=92)
    for n, c, m in [('Estancia', (150, 130, 110), 'lineas'), ('Cocina', (110, 100, 90), 'arcos'), ('Recámara', (130, 115, 100), 'lineas')]:
        ilustracion(n, 2400, 1350, c, m).save(FO / 'interiores' / f'{n.lower().replace("á", "a")}.jpg', quality=92)
    paisaje(3840, 1700).save(FO / 'vista.jpg', quality=92)
    a, pins = aerea()
    a.save(FO / 'aerea.jpg', quality=92)
    print('puntos del mapa:', pins)
    if solo_fotos:
        return
    # renders 360°: base + una variante por opción, en cada hora
    var = {'sala': [{}, {'piso': 'b'}, {'piso': 'c'}, {'sofa': 'b'}, {'sofa': 'c'}], 'recamara': [{}, {'piso': 'b'}, {'piso': 'c'}, {'cama': 'b'}]}
    for hora in HORAS:
        (F360 / hora).mkdir(exist_ok=True)
        for v, lst in var.items():
            for s in lst:
                nombre = v + ''.join(f'__{k}__{o}' for k, o in s.items())
                render(v, s, hora).save(F360 / hora / f'{nombre}.png')
                print('  render', hora, nombre, flush=True)
    # miniaturas de los botones
    (F360 / 'muestras').mkdir(exist_ok=True)
    zz, xx = np.mgrid[0:120, 0:320] / 100.
    for k, f in PISOS.items():
        Image.fromarray(np.clip(f(xx * 1.0, zz * 1.0), 0, 255).astype(np.uint8)).save(F360 / 'muestras' / f'piso-{k}.png')
    for cat, ops in MUEBLES.items():
        for k, (c, _) in ops.items():
            sw = Image.new('RGB', (320, 120), c)
            ImageDraw.Draw(sw).rounded_rectangle([40, 30, 280, 100], 18, fill=tuple(int(x * .85) for x in c))
            sw.save(F360 / 'muestras' / f'{cat}-{k}.png')
    print('Listo.')


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'prueba':
        render('sala', {}, sys.argv[2] if len(sys.argv) > 2 else 'dia', W=1024).save('/tmp/prueba360.png')
    else:
        main(solo_fotos=len(sys.argv) > 1 and sys.argv[1] == 'fotos')
