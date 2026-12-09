#!/usr/bin/env node
/**
 * js/src/contact-widget.ts → js/contact-widget.js
 *
 * Node yalnız tip annotasiyalarını silir (stripTypeScriptTypes), əlavə paket və ya build addımı lazım deyil.
 * Mənbədə yalnız "silinə bilən" TypeScript işlədilir (enum, constructor parametr xassəsi yoxdur).
 *
 * İstifadəsi:  node tools/build-widget.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'js/src/contact-widget.ts');
const output = join(root, 'js/contact-widget.js');

const banner =
  '/* Avtomatik yaradılıb: js/src/contact-widget.ts → node tools/build-widget.mjs. Bu faylı əllə dəyişməyin. */\n';
const code = stripTypeScriptTypes(readFileSync(source, 'utf8'), { mode: 'strip' });
writeFileSync(output, banner + code);
console.log(`js/contact-widget.js yaradıldı (${(banner.length + code.length) / 1000} KB).`);
