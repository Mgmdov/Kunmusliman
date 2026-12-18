#!/usr/bin/env node
// Проверяет, что все локальные файлы, на которые ссылаются HTML/JS/CSS, существуют.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const walk = (d) =>
  readdirSync(join(ROOT, d)).flatMap((n) => {
    const p = join(d, n);
    return statSync(join(ROOT, p)).isDirectory() ? walk(p) : [p.split(sep).join('/')];
  });
const sources = [
  ...readdirSync(ROOT).filter((f) => f.endsWith('.html')),
  ...walk('js'),
  ...walk('css'),
  'manifest.json',
];
const ASSET = /\.(js|css|png|jpe?g|svg|webp|gif|m4a|mp3|json|html)$/i;
const missing = [];

for (const file of sources) {
  const text = readFileSync(join(ROOT, file), 'utf8');
  const refs = new Set();
  for (const m of text.matchAll(/(?:src|href)\s*=\s*["']([^"'#?]+)/g)) refs.add(m[1]);
  for (const m of text.matchAll(/url\(\s*["']?([^"')?#]+)/g)) refs.add(m[1]);
  for (const m of text.matchAll(/["'`]((?:\.\/)?(?:images|audio|azan|css|js|icons)\/[A-Za-z0-9_./-]+)["'`]/g))
    refs.add(m[1]);
  for (const ref of refs) {
    if (/^(https?:|data:|mailto:|tel:|blob:|javascript:|\/\/|#|\$\{)/.test(ref) || !ASSET.test(ref)) continue;
    // CSS url() считается от файла стилей, всё остальное — от корня приложения
    const base = file.endsWith('.css') ? dirname(file) : '.';
    const target = relative(ROOT, join(ROOT, base, ref));
    if (!existsSync(join(ROOT, target))) missing.push(`${file}: ${ref}`);
  }
}

if (missing.length) {
  console.error('Не найдены файлы:\n  ' + missing.join('\n  '));
  process.exit(1);
}
console.log(`Все ссылки на локальные файлы в порядке (${sources.length} файлов проверено)`);
