# Referencia de `proyecto.json`

Un proyecto es un objeto con datos generales y una lista de `secciones`. Cada sección tiene un `tipo` (el módulo que la dibuja), un `id` (se usa en la dirección: `#id`) y, si va en el menú, un texto `menu`. Las secciones se muestran en el orden de la lista; la primera es la portada.

Ejemplo completo: [`proyectos/ejemplo/proyecto.json`](../proyectos/ejemplo/proyecto.json).

## Convenciones

- **Imágenes**: se nombran sin tamaño ni extensión, como salen de `fotos.py`: `"img/amenidades/alberca"`. El motor elige el ancho según la pantalla. También se acepta un archivo directo: `"img/logo.svg"`.
- **Botones**: `["Texto", "destino", true]`. El tercer valor es opcional y vuelve el botón sólido (color de acento). Destinos:
  - `#seccion` o `#seccion/ancla`: lleva a una sección, o a un bloque con `id` dentro de ella.
  - `#lead` o `#lead:Mensaje`: abre el formulario de prospecto, opcionalmente con un mensaje ya escrito.
  - `matterport:ID`: abre el recorrido de Matterport.
  - `https://…`: abre otra página en una pestaña nueva.
- **Colores**: `"acento"`, `"secundario"` o un valor CSS como `"#9CC0D4"`.

## Datos generales

| Campo | Qué es |
|---|---|
| `nombre` | Nombre del desarrollo. |
| `titulo_pagina`, `descripcion` | Título y descripción para buscadores y para compartir. |
| `url_publica` | Dirección final, por ejemplo `https://lomas.netlify.app`. Se usa en la vista previa al compartir. |
| `imagen_compartir` | Imagen de la vista previa en WhatsApp y redes (1200×630 ideal). |
| `indexar` | `false` para que Google no la muestre mientras es borrador. |
| `logo` | Ruta del logo, en SVG o webp. |
| `marca` | `acento`, `acento_tinta` (texto sobre el acento), `secundario`, `fondo`, `texto`, `fuente` (Google Fonts), `logo_alto`, `logo_alto_movil`. |
| `matterport_base` | Prefijo de las ligas de Matterport (ya viene puesto). |
| `prospecto` | `boton`, `kicker`, `titulo`, `whatsapp` (con lada, solo números), `correo`, `sin_destino` (mensaje si no hay destino). |

## `torres`

El edificio con sus niveles. Cada torre se describe con su **geometría sobre la imagen**: las coordenadas en píxeles de la imagen original de las aristas verticales visibles. Con 2 aristas se ve una cara; con 3, una esquina con dos caras.

```json
"geometria": { "x": [330, 640, 800], "arriba": [330, 290, 350], "abajo": [1780, 1800, 1770] }
```

`x` son las posiciones horizontales de cada arista. `arriba` y `abajo` son la altura del techo del último nivel y la del piso del primero en esa arista. El motor reparte los niveles en partes iguales. Las coordenadas se miden en cualquier editor de imágenes.

| Campo de la sección | Qué es |
|---|---|
| `imagen`, `alt` | Imagen del conjunto. |
| `kicker`, `titulo`, `texto`, `cifras` | Panel de presentación. `cifras` es una lista de pares: `[["42","niveles"], …]`. |
| `inicio` | Torre y nivel iniciales: `{"torre":0,"nivel":18}`. |
| `pins` | Etiquetas sobre la imagen: `x`, `y` en %, `titulo`, `detalle`, `color`, `tarjeta` (`kicker`, `texto`, `botones`), `movil:false` para ocultarla en celular. |
| `botones` | Botones al pie del panel. |

| Campo de cada torre | Qué es |
|---|---|
| `nombre`, `corto`, `estado`, `color` | `corto` es el texto del selector (A, B…). |
| `niveles` | `{"desde":1,"hasta":30}`. |
| `nombres` | Nombres especiales: `{"24":"PH"}`. |
| `sombra` | `true` oscurece la torre (por construir). También acepta un trazo SVG propio. |
| `pin`, `tarjeta` | Etiqueta sobre la torre y la tarjeta que abre. `zoom:true` acerca la vista al tocarla. |
| `unidades` | `[{ "nombre", "nivel", "matterport", "m2", "texto" }]`. `nuevo_proyecto.py` las llena desde el CSV de Matterport. |
| `segmentos` | Rangos de niveles con precio: `{ "desde", "hasta", "titulo", "detalle", "texto", "sin_venta", "corto", "movil", "titulo_movil" }`. |
| `boton_info` | Botón extra en el panel: `["Ver precios", "#entorno/precios", "subtítulo"]`. |

## `pagina`

Una página con scroll, armada con `bloques`. Con `fondo` se agrega la torre semitransparente detrás, y baja al ritmo del scroll.

| Bloque | Campos |
|---|---|
| `encabezado` | `kicker`, `titulo`, `texto`, `nivel` (1 o 2), `id` (para ligar con `#pagina/id`). |
| `cifras` | `items: [["+20","Amenidades"], …]`. En computadora, los números cuentan al entrar. |
| `video` | `src_720`, `src_1280`, `poster`, `kicker`, `titulo`, `boton`. En celular solo se descarga si se toca. |
| `fachada` | Fotos en las ventanas del edificio. `fotos`, `patron` (filas: `F` = foto, `V` = vidrio), `columnas` (ancho relativo de cada bahía), `proporcion` (ancho/alto de la ventana), `marco`, `marco_2`, `cristal` (colores), `galeria` (título). |
| `amenidades` | `items: [{ "n", "g" (grupo), "d", "img", "gal" (fotos), "tag", "tours": [["Recorrido 360°","ID"]], "pend" }]`. Los filtros salen de los grupos. |
| `destacado` | Imagen grande con texto: `img`, `kicker`, `titulo`, `texto`, `botones`. |
| `mosaico` | Galería con la primera foto a todo lo ancho: `fotos`, `galeria`, `primera_ancha`. |
| `dos_columnas` | `grande` (un destacado) y `pila` (dos destacados). |
| `tipologias` | `items: [["81 m²","Tipo 2 · 2 recámaras"], …]`. |
| `precios` | Barras: `items: [["$8 mdp", 25], …]` y `unidad`. |
| `botones` | `items: [botón, …]`. |
| `nota` | `texto`. |

## `personalizador`

Ver [personalizador-360.md](personalizador-360.md). Campos: `carpeta` (`pn`), `kicker`, `plano`, `puertas` (`kicker`, `titulo`, `texto`), `cotizar_sufijo`, `inicio`, `vistas`, `ambientes`, `orden`, `categorias`, `ayuda`.

## `recorrido`

`espacios: [{ "k", "img", "kicker", "titulo", "texto", "boton", "puntos": [[x%, y%, "Título", "Descripción"], …] }]` y `botones`.

## `foto`

`img`, `enfoque` (por ejemplo `"0% 50%"`, qué parte de la foto se prioriza), `kicker`, `titulo`, `texto`, `botones`.

## `mapa`

`kicker`, `titulo`, `texto`, `inicio_scroll` (0 a 1: dónde empieza el desplazamiento horizontal en celular) y `vistas`. Cada vista lleva `nombre`, `img`, `zonas` (polígonos en píxeles de la imagen) y `pins`. Cada pin lleva `x`, `y` en %, `t`, `d`, `color`, `fotos` y `galeria`. Los puntos parpadean y abren sus fotos.
