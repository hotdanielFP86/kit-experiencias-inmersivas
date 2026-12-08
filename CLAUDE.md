# Kit de experiencias inmersivas — guía para desarrollar con Claude

## Qué es
Un motor web estático (motor/) que arma experiencias inmersivas de desarrollos inmobiliarios
a partir de un archivo de datos por proyecto (proyectos/<p>/proyecto.json). Todo en español.

## Reglas del equipo (no negociables)
- **El usuario revisa y autoriza todo.** No hagas cambios que no se pidieron; si ves una mejora, propónla y espera respuesta.
- **Celular primero.** Prueba cada cambio en 390×844 (iPhone 13) y luego en 1440×900.
- **Fotos sin blur, sin filtros, sin retoque** salvo que se pida. Solo reducir tamaño (Lanczos/INTER_AREA).
- **No reinventar el edificio:** fachadas, torres y espacios se basan en el material real del cliente.
- **Material de clientes fuera del repo del kit.** `proyectos/*` está ignorado salvo `ejemplo`.
- Las IAs externas de generación (imagen o video) solo se usan con autorización explícita.
- Entrega final en .zip solo cuando el usuario diga "versión final".

## Arquitectura
- `motor/index.html` — esqueleto: barra, menú, diálogos (galería y prospecto).
- `motor/estilos.css` — estilos; colores vía variables (`--acento`, `--secundario`, `--fondo`…) que llegan de `marca`.
- `motor/motor.js` — lee `proyecto.json` + `imagenes.json`; cada sección es un módulo en `MOD[tipo](S, c)`
  que pinta su `<section>` y devuelve ganchos opcionales: `entrar()`, `salir()`, `precarga(paso)`, `parallax`, `panear`.
  - Navegación por hash: `#seccion` o `#seccion/ancla`.
  - `img(base)` arma `srcset` con los anchos de `imagenes.json`; las imágenes son perezosas (`data-src`) y se
    hidratan al entrar a la sección o en la precarga.
  - Personalizador: WebGL equirectangular; compone base + capas RGBA en un canvas 2D según `pn/capas.json`.
    Cambiar una opción solo repinta su rectángulo (`part`). Archivos: `pn/{vista}{_hora}-{tam}.webp` y
    `pn/{vista}_{cat}_{opc}{_hora}-{tam}.webp`; la hora "dia" no lleva sufijo.
- `herramientas/` — Python (Pillow, NumPy, OpenCV). Ver `--help` de cada una.

## Agregar un módulo nuevo
1. Escribe `MOD.minombre = (S, c) => { S.innerHTML = …; return { entrar(){…} } }` en motor.js.
2. Estilos con prefijo `.minombre` en estilos.css (celular primero).
3. Documenta sus campos en docs/proyecto-json.md y úsalo en proyectos/ejemplo/proyecto.json.
4. Prueba en celular y computadora con `herramientas/construir.py ejemplo --servir`.

## Errores conocidos que ya se resolvieron (no repetir)
- Al leer capas con OpenCV usa `cv2.IMREAD_UNCHANGED`: `imread` normal tira la transparencia y aparecen bloques negros.
- Calcula las máscaras de capas con la luz de día y reúsalas en las otras horas (de noche salen a parches).
- La transparencia de un mueble solo debe cubrir el mueble: si incluye el piso de la base, al cambiar de piso
  reaparece el piso original bajo el mueble.
- Suaviza el borde de la máscara hacia adentro; hacia afuera deja líneas oscuras ("cortes").
- Entre secciones solo hay un barrido oscuro translúcido: sin destellos ni franjas brillantes.
- La galería se cierra al tocar fuera de la foto.
