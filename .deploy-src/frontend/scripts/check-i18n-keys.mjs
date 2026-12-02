/**
 * i18n key parity check.
 *
 * 1. Collects every `t('...')` key used under `src/`.
 * 2. Parses the `kk`, `ru` and `en` dictionaries into flat dotted key sets.
 * 3. Reports keys that are used but not translated, and keys that exist in one
 *    language but not in the others.
 *
 * Usage:  node scripts/check-i18n-keys.mjs
 * Exits with code 1 when a problem is found, so it can run in CI.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const srcDir = join(here, '..', 'src');
const i18nDir = join(srcDir, 'i18n');
const languages = ['ru', 'kk', 'en'];

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      walk(full, out);
    } else if (['.ts', '.tsx'].includes(extname(full))) {
      out.push(full);
    }
  }
  return out;
}

/** Collect `t('key')` usages. Template literals and dynamic keys are ignored. */
function collectUsedKeys(files) {
  const used = new Set();
  const pattern = /\bt\(\s*['"]([A-Za-z0-9_.]+)['"]/g;
  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(pattern)) {
      used.add(match[1]);
    }
  }
  return used;
}

/**
 * Parse a dictionary file into a flat set of dotted keys.
 * The dictionaries are plain object literals, so indentation identifies nesting.
 */
function parseDictionary(file) {
  const keys = new Set();
  const stack = [];
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].replace(/\s+$/, '');
    if (!line.trim() || line.trim().startsWith('//') || line.trim().startsWith('*')) continue;

    const section = /^(\s*)([A-Za-z0-9_]+):\s*\{/.exec(line);
    if (section) {
      const indent = section[1].length;
      while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
      stack.push({ indent, name: section[2] });
      continue;
    }

    // A key whose string value sits on the following line.
    const pending = /^(\s*)([A-Za-z0-9_]+):\s*$/.exec(line);
    if (pending) {
      const next = lines[index + 1] ?? '';
      if (!/^\s*['"]/.test(next)) continue;
      const indent = pending[1].length;
      while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
      keys.add([...stack.map((entry) => entry.name), pending[2]].join('.'));
      index += 1;
      continue;
    }

    const leaf = /^(\s*)([A-Za-z0-9_]+):\s*['"]/.exec(line);
    if (leaf) {
      const indent = leaf[1].length;
      while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
      const path = [...stack.map((entry) => entry.name), leaf[2]].join('.');
      keys.add(path);
    }
  }
  return keys;
}

const files = walk(srcDir);
const used = collectUsedKeys(files);

const dictionaries = Object.fromEntries(
  languages.map((language) => [language, parseDictionary(join(i18nDir, `${language}.ts`))]),
);

let problems = 0;

for (const language of languages) {
  const missing = [...used].filter((key) => !dictionaries[language].has(key)).sort();
  if (missing.length) {
    problems += missing.length;
    console.log(`\n[${language}] used but missing (${missing.length}):`);
    for (const key of missing) console.log(`  - ${key}`);
  }
}

const reference = dictionaries.ru;
for (const language of languages.filter((item) => item !== 'ru')) {
  const missing = [...reference].filter((key) => !dictionaries[language].has(key)).sort();
  if (missing.length) {
    problems += missing.length;
    console.log(`\n[${language}] missing compared to ru (${missing.length}):`);
    for (const key of missing) console.log(`  - ${key}`);
  }
}

const unused = [...reference].filter(
  (key) => !used.has(key) && !key.startsWith('admin.') && !key.startsWith('forms.'),
);

if (problems) {
  console.log(`\n${problems} i18n problem(s) found.`);
  process.exit(1);
}

console.log(
  `i18n OK — ${used.size} keys used, ${reference.size} keys in ru, kk/en in parity.`,
);
if (unused.length) {
  console.log(`(${unused.length} dictionary key(s) currently unused)`);
}
