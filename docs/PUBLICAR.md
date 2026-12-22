# Empaquetar y publicar en la Chrome Web Store

Guía para publicar una versión nueva, o una copia propia del proyecto (en ese caso, revisa antes «Hacer tu propia versión» en el README).

## 1. Antes de empaquetar
- [ ] `npm test` pasa.
- [ ] Las pruebas manuales de `docs/PRUEBAS.md` se hicieron en Google real.
- [ ] `version` en `manifest.json` es mayor que la publicada. La tienda no acepta números repetidos ni menores.
- [ ] `DONATION_URL`, `ISSUES_URL`, `FAQ_URLS` y `REVIEW_URL` en `src/config.js` apuntan a los sitios correctos.

## 2. Crear el .zip

```bash
bash tools/build-zip.sh
```

Genera `dist/buscar-sin-ia-<versión>.zip` con `manifest.json` en la raíz y solo los archivos de la extensión (`_locales`, `src`, `popup`, `options`, `ui`, `fonts` y los PNG de `icons`). No incluye pruebas, documentación ni herramientas.

Sin bash (Windows), comprime a mano esas carpetas y archivos. `manifest.json` tiene que quedar en la **raíz** del zip, no dentro de otra carpeta.

Para comprobarlo, descomprime el zip en una carpeta nueva y cárgalo con «Cargar extensión sin empaquetar». No debe dar errores.

## 3. Paquete completo para la tienda

```bash
node tools/store-assets.cjs   # capturas e imágenes en store/
bash tools/store-package.sh   # dist/paquete-tienda-<versión>.zip
```

El paquete trae el zip de la extensión, una carpeta por idioma (descripción larga y capturas en orden), los recursos universales (ícono, imagen promocional y marquesina) y un `LEEME.txt` con los pasos en el panel. `store-package.sh` ejecuta antes `tools/check-listing.py`, que revisa que las descripciones no tengan dominios ni palabras repetidas de más.

La primera captura («antes / después») sale de dos capturas reales de Google, con la extensión en pausa y activa:

1. Busca algo con resumen de IA y anuncios. Con la ventana a unos 1280 px de ancho, **pausa** la extensión, recarga y captura solo la zona de resultados (desde el logo de Google hacia abajo, unos 860 px de ancho).
2. **Activa** la extensión, recarga y captura la misma zona, del mismo tamaño.
3. `node tools/store-screenshot.cjs --antes antes.png --despues despues.png --lang es` → `store/captura-1-es.png`. Repite con `--lang en`, `--lang pt` y `--lang pt-PT`.
4. Comprueba que no se vea información personal (ubicación, foto de perfil, otras pestañas).

## 4. Primera publicación
1. Crea una cuenta en https://chrome.google.com/webstore/devconsole. Tiene una cuota única de registro y pide verificar un correo de contacto.
2. **Nuevo elemento** → sube el zip.
3. **Ficha de Play Store** (Store listing): textos de `docs/FICHA-CWS.md`.
   - Idioma predeterminado: español. Agrega inglés, portugués (Brasil) y portugués (Portugal).
   - Categoría: Productividad.
   - Ícono, capturas e imágenes: las del paquete del paso 3.
4. **Prácticas de privacidad:** justificaciones y respuestas de `docs/FICHA-CWS.md`. La URL de la política de privacidad debe ser pública (por ejemplo, `PRIVACY.md` en GitHub).
5. **Distribución:** pública, gratis, todos los países.
6. **Enviar para revisión.** Con permisos de host, la revisión puede tardar de unas horas a varios días.

## 5. Actualizaciones
1. Sube `version` en `manifest.json`.
2. Arma el paquete (paso 3).
3. En el panel: **Paquete → Subir paquete nuevo**, actualiza la descripción y las capturas de cada idioma si cambiaron y envía a revisión. Mientras una revisión está pendiente no se puede subir otro paquete; si hace falta, el menú ⋮ de la ficha tiene «Cancelar la revisión».
4. La página web (`site/`) se publica sola al fusionar en `main` (`.github/workflows/pages.yml`). Si describe funciones nuevas, conviene fusionar cuando la tienda ya aprobó la versión.
5. Agregar dominios de país en `host_permissions` hace que Chrome vuelva a pedir permiso a quienes ya tienen la extensión. Conviene agrupar esos cambios en una sola versión.

## Causas frecuentes de rechazo
- Usar «Google» o sus logos como nombre principal: el nombre es «Buscar sin IA» y «para Google» solo va como descripción.
- Permisos sin justificar: usa los textos de `docs/FICHA-CWS.md`.
- Descripción con palabras clave repetidas, listas de dominios o testimonios: `tools/check-listing.py` lo detecta.
- Código remoto u ofuscado: no hay; todo el código es local y legible.
