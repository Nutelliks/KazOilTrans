const fs = require('fs');
const path = require('path');
const ts = require('typescript');

function load(f, n) {
  const s = fs.readFileSync(f, 'utf8');
  const o = ts.transpileModule(s, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const sb = { module: { exports: {} }, exports: {} };
  new Function('module', 'exports', 'require', o)(sb.module, sb.module.exports, require);
  return sb.module.exports[n];
}

const ru = load('src/i18n/ru.ts', 'ru');
function paths(o, p = '') {
  const r = [];
  for (const [k, v] of Object.entries(o)) {
    const q = p ? p + '.' + k : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) r.push(...paths(v, q));
    else r.push(q);
  }
  return r;
}
const keys = paths(ru);

function walk(d) {
  let o = [];
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) o = o.concat(walk(p));
    else if (/\.(ts|tsx)$/.test(e.name)) o.push(p);
  }
  return o;
}
const files = walk('src').filter((f) => !f.includes(path.join('src', 'i18n')));
const blob = files.map((f) => fs.readFileSync(f, 'utf8')).join('\n');

const unused = keys.filter((k) => {
  const variants = [
    "'" + k + "'",
    '"' + k + '"',
    '`' + k + '`',
    "'" + k.split('.').pop() + "'",
  ];
  return !variants.some((v) => blob.includes(v));
});

console.log('UNUSED KEYS (' + unused.length + '):');
console.log(unused.join('\n'));
