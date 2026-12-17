#!/usr/bin/env bash
# Arma el paquete para la Chrome Web Store: la extensión, una carpeta por idioma
# (descripción + 4 capturas en orden), los recursos universales y un LEEME.
#   bash tools/store-package.sh   → dist/paquete-tienda-<versión>.zip
# Antes: node tools/store-assets.cjs (capturas) y python3 tools/check-listing.py.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 tools/check-listing.py
bash tools/build-zip.sh >/dev/null
VERSION=$(node -p "require('./manifest.json').version")
NAME="paquete-tienda-${VERSION}"
TMP=$(mktemp -d); P="$TMP/$NAME"; mkdir -p "$P"
cp "dist/buscar-sin-ia-${VERSION}.zip" "$P/0-extension-buscar-sin-ia-${VERSION}.zip"
python3 - "$P" <<'PY'
import re, sys
p = sys.argv[1]
s = open('docs/FICHA-CWS.md', encoding='utf-8').read()
for label, d in [('Descripción larga', '1-espanol'), ('Long description', '2-ingles'),
                 ('Descrição longa', '3-portugues-brasil'), ('Descrição longa (Portugal)', '4-portugues-portugal')]:
    import os; os.makedirs(f'{p}/{d}', exist_ok=True)
    t = re.search(r'\*\*' + re.escape(label) + r'\*\*\s*```\n(.*?)```', s, re.S).group(1)
    open(f'{p}/{d}/descripcion-larga.txt', 'w', encoding='utf-8').write(t)
PY
for spec in 1-espanol:es 2-ingles:en 3-portugues-brasil:pt 4-portugues-portugal:pt-PT 5-universales:en; do
  dir=${spec%%:*}; l=${spec##*:}; mkdir -p "$P/$dir"
  cp "store/captura-1-$l.png" "$P/$dir/captura-1-antes-despues.png"
  cp "store/captura-investigacion-$l.png" "$P/$dir/captura-2-modo-investigacion.png"
  cp "store/captura-interfaz-$l.png" "$P/$dir/captura-3-interfaz.png"
  cp "store/captura-enfoque-$l.png" "$P/$dir/captura-4-modo-enfoque.png"
done
cp store/mosaico-440x280-es.png "$P/5-universales/imagen-promocional-pequena-440x280.png"
cp store/marquesina-1400x560-es.png "$P/5-universales/tarjeta-marquesina-1400x560.png"
cp store/icono-tienda-128.png "$P/5-universales/icono-tienda-128.png"
cat > "$P/LEEME.txt" <<TXT
BUSCAR SIN IA ${VERSION} · PAQUETE PARA LA CHROME WEB STORE
==============================================================

QUÉ HAY EN ESTA CARPETA
  0-extension-buscar-sin-ia-${VERSION}.zip  La extensión. Se sube tal cual, sin descomprimir.
  1-espanol, 2-ingles, 3-portugues-brasil, 4-portugues-portugal
     descripcion-larga.txt + 4 capturas de 1280×800, en orden:
     captura-1 antes / después · captura-2 modo investigación · captura-3 panel y opciones · captura-4 modo enfoque
  5-universales  Capturas en inglés para el resto de idiomas, imagen promocional pequeña (440×280),
                 tarjeta de marquesina (1400×560) e ícono (128×128).
  No hace falta video: es opcional y la ficha funciona bien sin él.

PASO A PASO
1) Entra en https://chrome.google.com/webstore/devconsole con la cuenta de la extensión
   y abre «Buscar sin IA».

2) PAQUETE
   Menú de la izquierda → Paquete → Subir paquete nuevo → elige 0-extension-buscar-sin-ia-${VERSION}.zip.
   Debe aparecer la versión ${VERSION}. El nombre y la descripción corta salen del zip:
   no se escriben a mano.

3) FICHA (Ficha de Play Store) — repite en cada idioma con el selector de idioma de arriba:
   Español → 1-espanol · English → 2-ingles · Português (Brasil) → 3-portugues-brasil
   Português (Portugal) → 4-portugues-portugal
   a. Borra todo el texto de «Descripción» y pega descripcion-larga.txt completo.
   b. En «Capturas de pantalla», borra las anteriores y sube captura-1, 2, 3 y 4 en ese orden.
   c. Guarda el borrador antes de cambiar de idioma.
   En la ficha predeterminada (o donde el panel pida recursos generales) usa 5-universales.
   El ícono, la imagen pequeña y la marquesina no cambiaron: súbelos solo si el panel los pide.

4) PRÁCTICAS DE PRIVACIDAD — no cambia nada:
   sin permisos nuevos, sin código remoto, sin recopilar datos. Revisa que siga todo igual.
   (La letra para dislexia va dentro de la extensión; no es un permiso nuevo.)

5) ENVIAR A REVISIÓN
   - Deja DESMARCADA la casilla de «reglas estáticas seguras de declarativeNetRequest».
   - Si te lo pregunta, elige publicar automáticamente al aprobarse.
   - Pulsa «Enviar para revisión». Suele tardar de unas horas a unos días; llega un correo.

6) CUANDO LA APRUEBEN
   Fusiona la pull request de la versión ${VERSION} en GitHub: así el sitio pasa a explicar
   los modos nuevos justo cuando la gente ya los tiene.
TXT
rm -f "dist/${NAME}.zip"
(cd "$TMP" && zip -qr "$OLDPWD/dist/${NAME}.zip" "$NAME")
rm -rf "$TMP"
echo "Listo: dist/${NAME}.zip"
