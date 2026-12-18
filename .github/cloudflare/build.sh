#!/usr/bin/env bash
set -euo pipefail

# Only the exported copy is rewritten. Pages settings come from the target project.
cd "${1:?Expected an isolated export of the site}"
for path in .git .wrangler wrangler.{json,jsonc,toml} dist; do
  if [[ -e "$path" ]]; then
    echo "Unexpected $path in the deployment directory" >&2
    exit 1
  fi
done
sed -i 's/triplexsolutio\.pages\.dev/triplexsolutio.dev/g' \
  index.html colaboraciones.html ops/media-kit.html robots.txt sitemap.xml \
  guia/envio.mjs guia/envio.test.mjs
node --test guia/envio.test.mjs ops/contenido.test.mjs
node build.mjs
test -s functions/api/guia-gratuita-ia.js
test -s dist/muestras/guia-ia.pdf
grep -Fq 'rel="canonical" href="https://triplexsolutio.dev/"' dist/index.html
grep -Fq 'https://triplexsolutio.dev/colaboraciones' dist/sitemap.xml
grep -Fq 'https://triplexsolutio.dev' guia/envio.mjs
if grep -rIlF 'triplexsolutio.pages.dev' dist functions guia; then
  echo 'Unexpected legacy URL in the production build' >&2
  exit 1
fi
