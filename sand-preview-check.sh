#!/bin/sh
set -eu
deps="$(mktemp -d)"
trap 'rm -rf "$deps"' EXIT
npm install --prefix "$deps" --no-audit --no-fund --ignore-scripts @sparticuz/chromium@131.0.1 playwright-core@1.49.1
export NODE_PATH="$deps/node_modules"
# Chromium needs the matching Amazon Linux runtime libraries on the build worker.
node -e 'process.stdout.write(require("zlib").brotliDecompressSync(require("fs").readFileSync(process.env.NODE_PATH+"/@sparticuz/chromium/bin/al2023.tar.br")))' | tar -xf - -C "$deps"
export LD_LIBRARY_PATH="$deps/lib:${LD_LIBRARY_PATH:-}"
node qa-sand.cjs
