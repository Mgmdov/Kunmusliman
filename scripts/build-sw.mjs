#!/usr/bin/env node
// Пересобирает список файлов и версию кэша в sw.js.
//   node scripts/build-sw.mjs          — обновить sw.js
//   node scripts/build-sw.mjs --check  — только проверить (для CI), код 1 если sw.js устарел
//
// CACHE_NAME = хеш содержимого всех файлов приложения. Любое изменение JS/CSS/HTML/картинок
// автоматически даёт новую версию кэша — больше не нужно поднимать её вручную.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const ROOT_FILES = [
  'index.html',
  'manifest.json',
  'icon-192.png',
  'icon-512.png',
  'apple-touch-icon.png',
  'privacy.html',
  'terms.html',
  'delete-account.html',
];
const PRECACHE_DIRS = ['css', 'js', 'images', 'audio'];
// Большие файлы: участвуют в версии, но кэшируются только при первом использовании.
const LAZY_DIRS = ['azan'];

function walk(dir) {
  const abs = join(ROOT, dir);
  let out = [];
  for (const name of readdirSync(abs).sort()) {
    if (name.startsWith('.')) continue;
    const p = join(abs, name);
    if (statSync(p).isDirectory()) out = out.concat(walk(relative(ROOT, p)));
    else out.push(relative(ROOT, p).split(sep).join('/'));
  }
  return out;
}

const precache = [...ROOT_FILES, ...PRECACHE_DIRS.flatMap(walk)];
const versioned = [...precache, ...LAZY_DIRS.flatMap(walk)].sort();

const hash = createHash('sha256');
for (const f of versioned) {
  hash.update(f + '\0');
  hash.update(readFileSync(join(ROOT, f)));
}
const cacheName = 'kunmusliman-' + hash.digest('hex').slice(0, 12);

const swPath = join(ROOT, 'sw.js');
const sw = readFileSync(swPath, 'utf8');
const block = `// BEGIN GENERATED (scripts/build-sw.mjs) — не редактируйте вручную
const CACHE_NAME = '${cacheName}';
const APP_SHELL = [
  './',
${precache.map((f) => `  './${f}'`).join(',\n')}
];
// END GENERATED`;
const next = sw.replace(/\/\/ BEGIN GENERATED[\s\S]*?\/\/ END GENERATED/, block);
if (next === sw && !sw.includes(block)) {
  console.error('Маркеры BEGIN/END GENERATED не найдены в sw.js');
  process.exit(2);
}

if (process.argv.includes('--check')) {
  if (next !== sw) {
    console.error('sw.js устарел. Запустите: node scripts/build-sw.mjs');
    process.exit(1);
  }
  console.log('sw.js актуален:', cacheName, `(${precache.length} файлов в precache)`);
} else {
  writeFileSync(swPath, next);
  console.log('sw.js обновлён:', cacheName, `(${precache.length} файлов в precache)`);
}
