#!/bin/sh
set -eu
deps="$(mktemp -d)"
trap 'rm -rf "$deps"' EXIT
npm install --prefix "$deps" --no-audit --no-fund --ignore-scripts @sparticuz/chromium@131.0.1 playwright-core@1.49.1
NODE_PATH="$deps/node_modules" node qa-sand.cjs
