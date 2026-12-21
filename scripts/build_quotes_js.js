#!/usr/bin/env node
/**
 * 生成 js/milestone_quotes.js（运行时懒加载数据）
 * 源数据：data/teaching/milestone_quotes.json（逐条对照维基文库卷页人工核验的原文节引）
 * 用法：node scripts/build_quotes_js.js [--check]
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'data', 'teaching', 'milestone_quotes.json');
const OUT = path.join(ROOT, 'js', 'milestone_quotes.js');
const checkOnly = process.argv.includes('--check');

function loadWindowVar(relPath, varName) {
  const code = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  const ctx = { window: {} };
  vm.runInNewContext(code, ctx);
  if (!ctx.window[varName]) throw new Error('Missing window.' + varName + ' in ' + relPath);
  return ctx.window[varName];
}

const sources = loadWindowVar('js/milestone_sources.js', 'ATLAS_MILESTONE_SOURCES');
const data = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const map = {};
const errors = [];
for (const it of data.quotes || []) {
  if (!it || !it.key || !it.q || !it.src || !it.u) { errors.push('Bad entry: ' + JSON.stringify(it && it.key)); continue; }
  if (map[it.key]) { errors.push('Duplicate key: ' + it.key); continue; }
  const groups = sources[it.key];
  if (!groups) { errors.push('Unknown milestone key: ' + it.key); continue; }
  const listed = groups.some(([title, chapters]) => title === it.work && (chapters || []).includes(it.ch));
  if (!listed) errors.push(`Source not listed for ${it.key}: ${it.work} ${it.ch}`);
  if (!/^https:\/\/zh\.wikisource\.org\/wiki\//.test(it.u)) errors.push('Non-Wikisource URL: ' + it.key);
  const rec = { q: it.q, src: it.src, u: it.u };
  if (it.note) rec.note = it.note;
  map[it.key] = rec;
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
const banner = '// 教学衍生版数据：重点事件原文节引（逐条对照维基文库卷页核验，节引处标省略号）\n' +
  '// 源文件：data/teaching/milestone_quotes.json；重建：node scripts/build_quotes_js.js\n';
const out = banner + 'window.ATLAS_MILESTONE_QUOTES = ' + JSON.stringify(map, null, 2) + ';\n';
if (checkOnly) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (cur !== out) { console.error('js/milestone_quotes.js is out of date; run node scripts/build_quotes_js.js'); process.exit(1); }
  console.log('milestone_quotes.js up to date (' + Object.keys(map).length + ' quotes)');
} else {
  fs.writeFileSync(OUT, out, 'utf8');
  console.log('wrote js/milestone_quotes.js (' + Object.keys(map).length + ' quotes, ' + Buffer.byteLength(out) + ' bytes)');
}