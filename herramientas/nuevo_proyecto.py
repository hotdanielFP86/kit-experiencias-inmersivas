#!/usr/bin/env python3
"""Crea la carpeta de un proyecto nuevo, lista para llenar.

  python3 herramientas/nuevo_proyecto.py "Residencial Lomas"
  python3 herramientas/nuevo_proyecto.py "Residencial Lomas" --matterport metrics.csv --carpeta "Lomas"

Con --matterport lee el CSV de estadísticas de Matterport (Space Statistics) y toma los espacios
de la carpeta indicada (o cuyo nombre contenga --filtro). Los que tienen un número de departamento
(p. ej. "Lomas 1203") se agregan como unidades de la torre en su nivel (1203 -> nivel 12);
los demás quedan como recorridos 360° para amenidades. También se guarda matterport.json con
nombre, liga y visitas de cada espacio, para decidir cuáles mostrar.
"""
import argparse, csv, json, re, sys, unicodedata
from pathlib import Path

KIT = Path(__file__).resolve().parent.parent


def slug(t):
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')


def leer_csv(p, carpeta, filtro):
    filas = list(csv.reader(open(p, encoding='utf-8-sig')))
    i = next((n for n, r in enumerate(filas) if r and r[0] == 'Space name'), None)
    if i is None:
        sys.exit('El CSV no parece ser de Matterport (no tiene la columna "Space name").')
    cab = filas[i]
    out = []
    for r in filas[i + 1:]:
        if len(r) < len(cab):
            continue
        d = dict(zip(cab, r))
        if d.get('Deleted status', '').lower().startswith('deleted'):
            continue
        if carpeta and d.get('Parent folder name', '').strip().lower() != carpeta.lower():
            continue
        if filtro and filtro.lower() not in d['Space name'].lower():
            continue
        out.append({'nombre': d['Space name'].strip(), 'id': d['Space Details URL'].rstrip('/').split('/')[-1],
                    'visitas': int(d.get('Visits') or 0), 'publico': d.get('Public status') == 'Public'})
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('nombre')
    ap.add_argument('--matterport', help='CSV de estadísticas de Matterport')
    ap.add_argument('--carpeta', help='"Parent folder name" de Matterport')
    ap.add_argument('--filtro', help='texto que debe aparecer en el nombre del espacio')
    a = ap.parse_args()
    s = slug(a.nombre)
    d = KIT / 'proyectos' / s
    if d.exists():
        sys.exit(f'Ya existe {d}')
    for sub in ('fotos_originales', 'fuente_360/dia', 'fuente_360/muestras', 'img', 'pn'):
        (d / sub).mkdir(parents=True)
    unidades, tours = [], []
    if a.matterport:
        esp = leer_csv(a.matterport, a.carpeta, a.filtro)
        (d / 'matterport.json').write_text(json.dumps(esp, ensure_ascii=False, indent=1))
        for e in esp:
            m = re.search(r'\b(\d{3,4})\b', e['nombre'])
            if m:
                n = int(m[1])
                unidades.append({'nombre': f'Departamento {n}', 'nivel': n // 100, 'matterport': e['id']})
            else:
                tours.append([e['nombre'], e['id']])
        print(f'{len(esp)} espacios de Matterport: {len(unidades)} departamentos y {len(tours)} recorridos de áreas comunes')
    niveles = sorted({u['nivel'] for u in unidades}) or [1, 20]
    P = {
        'nombre': a.nombre,
        'descripcion': f'Recorre {a.nombre}: elige tu nivel, conoce las amenidades y personaliza tu departamento.',
        'url_publica': '',
        'indexar': False,
        'logo': '',
        'marca': {'acento': '#D2AE73', 'acento_tinta': '#1A1408', 'secundario': '#9CC0D4', 'fondo': '#0C0D0F', 'fuente': 'Hanken Grotesk'},
        'prospecto': {'boton': 'Agendar visita', 'kicker': 'Agenda tu visita', 'titulo': f'Conoce {a.nombre}', 'whatsapp': '', 'correo': ''},
        'secciones': [
            {'tipo': 'torres', 'id': 'torres', 'menu': 'Torres', 'imagen': 'img/conjunto',
             'kicker': a.nombre, 'titulo': 'Elige tu nivel', 'texto': '',
             'torres': [{'nombre': 'Torre', 'estado': '', 'color': 'acento',
                         'niveles': {'desde': min(niveles[0], 1), 'hasta': max(niveles[-1], 2)},
                         'geometria': {'x': [100, 300, 400], 'arriba': [200, 180, 220], 'abajo': [1300, 1320, 1290]},
                         'unidades': unidades}],
             'botones': [['Ver amenidades', '#amenidades']]},
            {'tipo': 'pagina', 'id': 'amenidades', 'menu': 'Amenidades', 'bloques': [
                {'tipo': 'encabezado', 'kicker': a.nombre, 'titulo': 'Amenidades'},
                {'tipo': 'amenidades', 'items': [{'n': t, 'g': 'Recorridos 360°', 'd': '', 'tours': [['Recorrido 360°', i]]} for t, i in tours]
                 or [{'n': 'Amenidad', 'g': 'Social', 'd': 'Descripción'}]}]},
        ],
    }
    (d / 'proyecto.json').write_text(json.dumps(P, ensure_ascii=False, indent=1))
    (d / 'imagenes.json').write_text('{}')
    print(f'Proyecto creado en {d}\nSiguiente: pon las fotos en fotos_originales/ y corre herramientas/fotos.py {d.relative_to(KIT)}')


if __name__ == '__main__':
    main()
