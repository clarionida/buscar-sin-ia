#!/usr/bin/env bash
# Arma el paquete para la Chrome Web Store: la extensión, una carpeta por idioma
# (descripción + 3 capturas en orden), los recursos universales y un LEEME.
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
done
cp store/mosaico-440x280-es.png "$P/5-universales/imagen-promocional-pequena-440x280.png"
cp store/marquesina-1400x560-es.png "$P/5-universales/tarjeta-marquesina-1400x560.png"
cp store/icono-tienda-128.png "$P/5-universales/icono-tienda-128.png"
cat > "$P/LEEME.txt" <<TXT
BUSCAR SIN IA ${VERSION} · PAQUETE PARA LA CHROME WEB STORE
==============================================================

1) PAQUETE
   Panel de la tienda → la extensión → Paquete → Subir paquete nuevo
   → 0-extension-buscar-sin-ia-${VERSION}.zip (súbelo tal cual, sin descomprimir).

2) FICHA (Ficha de Play Store) — elige cada idioma en el selector de arriba:
   Español                → carpeta 1-espanol
   English                → carpeta 2-ingles
   Português (Brasil)     → carpeta 3-portugues-brasil
   Português (Portugal)   → carpeta 4-portugues-portugal
   En cada idioma: pega descripcion-larga.txt y sube, en orden, captura-1, captura-2 y captura-3
   (borra antes las capturas anteriores).

3) RECURSOS UNIVERSALES (una sola vez) → carpeta 5-universales
   Capturas universales (en inglés), imagen promocional pequeña, tarjeta de marquesina e ícono.

4) ENVIAR A REVISIÓN
   Deja DESMARCADA la casilla de «reglas estáticas seguras de declarativeNetRequest».
TXT
rm -f "dist/${NAME}.zip"
(cd "$TMP" && zip -qr "$OLDPWD/dist/${NAME}.zip" "$NAME")
rm -rf "$TMP"
echo "Listo: dist/${NAME}.zip"
