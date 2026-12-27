#!/usr/bin/env bash
# Rendert alle Figuren mit Blender und packt sie zu Sprite-Atlanten in dist/sprites/.
#   blender/alle_rendern.sh            # alle Figuren und Requisiten
#   blender/alle_rendern.sh muffel     # nur bestimmte Figuren (Atlas wird danach neu gepackt)
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")/.."
AUSGABE=blender/render
mkdir -p "$AUSGABE"
FIGUREN=("$@")
if [ ${#FIGUREN[@]} -eq 0 ]; then
  # alle Figuren und Requisiten (Winter und Jahreszeiten), wie blender/figuren.py sie kennt
  read -r -a FIGUREN <<< "$(blender -b --factory-startup --python blender/figuren.py -- "$AUSGABE" --liste 2>/dev/null | sed -n 's/^LISTE //p')"
fi
PARALLEL=${PARALLEL:-$(nproc)}
printf '%s\n' "${FIGUREN[@]}" | xargs -P "$PARALLEL" -I{} sh -c \
  'blender -b --factory-startup --python blender/figuren.py -- blender/render {} > blender/render/{}.log 2>&1 && echo "✔ {}" || { echo "✖ {} (siehe blender/render/{}.log)"; exit 1; }'
python3 blender/atlas.py "$AUSGABE" dist/sprites
