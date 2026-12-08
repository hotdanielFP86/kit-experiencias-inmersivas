# Personalizador 360°

El departamento se ve en 360° y el visitante cambia pisos y muebles, y la hora del día. Funciona con imágenes **equirectangulares** (proporción 2:1) y **capas**: solo se descarga y se pinta la zona que cambia, por eso es fluido en celular.

## 1. Qué pedir al artista 3D (o a la IA de render)

Por cada **vista** (estancia, recámara…) y cada **hora** (día obligatoria; amanecer, atardecer y noche opcionales):

1. **Render base**: todas las categorías con su primera opción.
2. **Un render por cada opción alternativa**, donde solo cambia esa categoría. Por ejemplo, la estancia con el sofá "b" y todo lo demás igual a la base.

Requisitos:
- La misma cámara, posición y encuadre en todos los renders de una vista.
- Equirectangular 2:1, idealmente de 6144×3072 o 4096×2048.
- Sin ruido de render: si el render tiene ruido, cada imagen sale distinta aunque nada cambie. Usa un denoiser o más muestras.
- La opción base de un mueble debe ser la que ocupa **más espacio**. Si la opción "b" es más chica, debajo se vería el piso de la base, que puede no ser el piso elegido.
- Las puertas, los marcos y todo lo que no se personaliza deben ser iguales en todos los renders.

## 2. Nombres de los archivos

```
fuente_360/
  dia/
    sala.jpg                   base
    sala__sofa__b.jpg          vista__categoria__opcion
    sala__piso__c.jpg
    recamara.jpg
    recamara__cama__b.jpg
  pm/   am/   no/              mismos nombres, otra luz
  muestras/                    opcional: sofa-a.jpg, piso-b.jpg… (miniaturas de los botones)
```

La primera opción de cada categoría se llama `a` (está en la base). Las demás, `b`, `c`, etc.

## 3. Procesar

```bash
python3 herramientas/capas_360.py proyectos/<p> --tamanos 2048,4096,6144
```

La herramienta:
- calcula qué píxeles cambian entre cada opción y la base, con la luz de día, y reúsa esa máscara en las demás horas;
- recorta la capa al rectángulo que cambia, con transparencia y borde suave hacia adentro;
- genera los tamaños pedidos y `pn/capas.json`.

El motor elige el tamaño según el equipo: 2048 en celulares modestos o con ahorro de datos, 4096 en la mayoría y 6144 en computadoras potentes.

## 4. Configurar en `proyecto.json`

```json
{
  "tipo": "personalizador", "id": "personaliza", "menu": "Personaliza", "destacado": true,
  "kicker": "Departamento Tipo B · 84 m²",
  "puertas": { "kicker": "Torre B", "titulo": "Departamento Tipo B", "texto": "84 m² · 2 recámaras" },
  "inicio": "sala",
  "vistas": {
    "sala": { "nombre": "Estancia", "yaw": 3.14,
      "puntos": [ { "ir": "recamara", "t": "Recámara", "u": 0.75, "v": 0.54 },
                  { "cat": "sofa", "t": "Cambiar sofá", "u": 0.99, "v": 0.64 } ] }
  },
  "ambientes": { "dia": "Día", "am": "Amanecer", "pm": "Atardecer", "no": "Noche" },
  "orden": ["piso", "sofa", "cama"],
  "categorias": {
    "sofa": { "nombre": "Sofá", "opciones": [ { "k": "a", "n": "Lino gris", "s": "Tres plazas", "proveedor": "…" } ] }
  }
}
```

- `yaw`: hacia dónde mira la cámara al entrar, en radianes. 0 es el centro de la imagen.
- `puntos`: `u` y `v` son la posición en la imagen equirectangular, de 0 a 1 (`u` horizontal, `v` vertical). Con `ir` el punto lleva a otra vista; con `cat` abre esa categoría.
- `orden`: en qué orden se encima cada capa. Primero los pisos, luego los muebles.
- `puertas`: al entrar, unas puertas de elevador cubren la carga y se abren solas.

## 5. Revisar antes de entregar

Revisa cada combinación en las cuatro horas, sobre todo de noche:
- No debe haber líneas oscuras alrededor de los muebles.
- Al cambiar el piso, el piso nuevo debe verse también bajo y junto a los muebles.
- Las puertas y los marcos deben conservar su color en todas las opciones.
