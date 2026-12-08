# Publicar un proyecto

## Netlify, arrastrando el zip (sin cuenta técnica)

1. `python3 herramientas/construir.py <proyecto> --zip`
2. Entra a app.netlify.com y abre **Projects**.
   - La primera vez, arrastra `dist/<proyecto>.zip` a la zona de **Deploy manually**.
   - Para actualizar, abre el proyecto, entra a **Deploys** y arrastra el zip nuevo. La dirección no cambia.
3. En **Project configuration → General**, cambia el nombre si quieres otra dirección (`<nombre>.netlify.app`).
4. Si el proyecto no debe ser público todavía, deja `"indexar": false` en `proyecto.json`. Con eso Google no lo muestra.

## Netlify, conectado al repositorio del proyecto (automático)

Si cada proyecto real vive en su propio repositorio privado, con el kit y la carpeta del proyecto, Netlify puede publicar solo con cada cambio:

- Build command: `pip install -r herramientas/requirements.txt && python3 herramientas/construir.py <proyecto>`
- Publish directory: `dist/<proyecto>`

## Cualquier otro servidor

`dist/<proyecto>/` es un sitio estático: se puede subir tal cual a cualquier hosting con HTTPS, como el servidor de Epya, S3 o GitHub Pages. El archivo `_headers` solo lo usa Netlify.

## Antes de compartir

- Pruébalo en un celular real, con datos móviles, no solo en wifi.
- Revisa la vista previa al compartir por WhatsApp. Necesita `url_publica` e `imagen_compartir`.
- Configura el WhatsApp o el correo de prospectos y envía una solicitud de prueba.
