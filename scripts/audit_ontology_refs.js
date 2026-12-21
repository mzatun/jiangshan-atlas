#!/usr/bin/env node
/** 审计本体 sourceRefs 是否全部能在站内数据库找到落点（朝代 / 大事记年份 / 人物 / 行迹 / 专题 / 摘录）。 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['js/lore_core.js', 'js/lore_detail.js', 'js/map_data.js', 'js/milestone_quotes.js']) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx);
}
const W = ctx.window;
const L = W.ATLAS_LORE_DATA;
const kb = JSON.parse(fs.readFileSync(path.join(ROOT, 'ontology', 'zhonghua-civilization-kb.json'), 'utf8'));
const dynasties = new Map(W.DYNASTY_DATA.map(d => [d.key, d]));
const quotes = W.ATLAS_MILESTONE_QUOTES || {};
const profiles = new Map(L.PERSON_PROFILES.map(p => [p.key, p]));
const journeys = new Set(L.HISTORICAL_JOURNEYS.map(j => j.key));
const bad = [];
let total = 0;
for (const node of kb.nodes) {
  for (const ref of node.sourceRefs || []) {
    total++;
    const prefix = ref.split(':')[0];
    const rest = ref.slice(prefix.length + 1);
    if (prefix === 'milestone') {
      const i = rest.lastIndexOf(':');
      const d = dynasties.get(rest.slice(0, i));
      const year = Number(rest.slice(i + 1));
      if (!d || !d.milestones.some(m => m.year === year)) bad.push([node.id, ref]);
    } else if (prefix === 'dynasty' && !dynasties.has(rest)) bad.push([node.id, ref]);
    else if (prefix === 'quote' && !(rest in quotes)) bad.push([node.id, ref]);
    else if ((prefix === 'person' || prefix === 'story') && !profiles.has(rest)) bad.push([node.id, ref]);
    else if (prefix === 'journey' && !journeys.has(rest)) bad.push([node.id, ref]);
  }
}
console.log(JSON.stringify({ checkedRefs: total, broken: bad.length, details: bad }, null, 2));
if (bad.length) process.exit(1);