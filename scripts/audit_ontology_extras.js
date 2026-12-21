#!/usr/bin/env node
/**
 * 校验本体节点的学术挂接完整性：
 * 1) 54 个 L4 文明节点均有站内地图深链 siteUrl；
 * 2) 27 条原文摘录、239 个维基文库卷次链接、138 幅人物/史事画像全部挂接到节点详情；
 * 3) 挂接集合与站点源数据一一对应，无遗漏、无空链接。
 * 用法：node scripts/audit_ontology_extras.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const KB_FILE = path.join(ROOT, 'ontology', 'zhonghua-civilization-kb.json');
const kb = JSON.parse(fs.readFileSync(KB_FILE, 'utf8'));

const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['js/lore_core.js', 'js/lore_detail.js', 'js/milestone_quotes.js', 'js/milestone_source_links.js', 'js/person_media.js']) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
}
const W = ctx.window;
const Q = W.ATLAS_MILESTONE_QUOTES || {};
const L = W.ATLAS_SOURCE_LINKS || {};
const M = W.ATLAS_PERSON_MEDIA || {};
const LD = W.ATLAS_LORE_DATA || {};
const PROFILE_KEYS = new Set((LD.PERSON_PROFILES || []).map(p => p.key));
const JOURNEY_KEYS = new Set((LD.HISTORICAL_JOURNEYS || []).map(j => j.key));
const labelSeen = new Set();
for (const n of kb.nodes || []) {
  if (labelSeen.has(n.label)) errors.push(`duplicate label: ${n.label}`);
  labelSeen.add(n.label);
}

const expectChapters = new Set();
for (const info of Object.values(L)) {
  for (const title of Object.values((info && info.chapters) || {})) {
    expectChapters.add('https://zh.wikisource.org/wiki/' + title.split('/').map(encodeURIComponent).join('/'));
  }
}
const expectMedia = new Set(Object.entries(M).filter(([, v]) => v && v.i && v.i.t && v.i.f).map(([k]) => k));
const expectQuotes = new Set(Object.keys(Q));

const errors = [];
const seenQuotes = new Set();
const seenChapters = new Set();
const seenMedia = new Set();
const l4 = kb.nodes.filter(n => n.level === 4);
const l3 = kb.nodes.filter(n => n.level === 3);

for (const n of l4) {
  if (!n.siteUrl || !/^\.\.\/index\.html(\?|$)/.test(n.siteUrl)) errors.push(`L4 ${n.id} missing/bad siteUrl`);
  else {
    const q = new URLSearchParams(n.siteUrl.split('?')[1] || '');
    if (![...q.keys()].some(k => ['year', 'event', 'journey', 'person'].includes(k))) errors.push(`L4 ${n.id} siteUrl has no map parameter`);
    if (q.has('year')) {
      const y = Number(q.get('year'));
      if (!Number.isInteger(y) || y < -403 || y > 2027) errors.push(`L4 ${n.id} site year out of range: ${q.get('year')}`);
    }
    if (q.has('event') && !PROFILE_KEYS.has(q.get('event'))) errors.push(`L4 ${n.id} unknown event key: ${q.get('event')}`);
    if (q.has('journey') && !JOURNEY_KEYS.has(q.get('journey'))) errors.push(`L4 ${n.id} unknown journey key: ${q.get('journey')}`);
    if (q.has('person')) {
      for (const p of q.get('person').split(',').filter(Boolean)) {
        if (!PROFILE_KEYS.has(p)) errors.push(`L4 ${n.id} unknown person key: ${p}`);
      }
    }
  }
  if (!n.siteLabel) errors.push(`L4 ${n.id} missing siteLabel`);
}
for (const n of [...l3, ...l4]) {
  for (const q of n.quotes || []) {
    if (!q.key || !q.text || !q.source || !q.url) errors.push(`node ${n.id} bad quote item`);
    seenQuotes.add(q.key);
  }
  for (const s of n.sourceLinks || []) {
    if (!s.book || !s.url || !s.url.startsWith('https://zh.wikisource.org/wiki/')) errors.push(`node ${n.id} bad source link`);
    seenChapters.add(s.url);
  }
  for (const p of n.portraits || []) {
    if (!p.key || !p.thumb || !p.page) errors.push(`node ${n.id} bad portrait`);
    seenMedia.add(p.key);
  }
}
const extraChapters = [...seenChapters].filter(u => !expectChapters.has(u));
if (extraChapters.length) {
  for (const n of [...l3, ...l4]) {
    for (const s of n.sourceLinks || []) {
      if (extraChapters.includes(s.url)) errors.push(`node ${n.id} extra source link ${s.book} ${s.chapter}`);
    }
  }
}
const missingQuotes = [...expectQuotes].filter(k => !seenQuotes.has(k));
const missingChapters = [...expectChapters].filter(u => !seenChapters.has(u));
const missingMedia = [...expectMedia].filter(k => !seenMedia.has(k));
if (missingQuotes.length) errors.push(`missing quotes: ${missingQuotes.length}`);
if (missingChapters.length) errors.push(`missing chapters: ${missingChapters.length}`);
if (missingMedia.length) errors.push(`missing media: ${missingMedia.length}`);
if (l4.length !== 54) errors.push(`L4 count ${l4.length} != 54`);

const out = {
  l4Nodes: l4.length,
  l4WithSiteUrl: l4.filter(n => n.siteUrl).length,
  dynastiesWithExtras: l3.filter(n => (n.quotes || []).length || (n.sourceLinks || []).length || (n.portraits || []).length).length,
  quotesAttached: seenQuotes.size,
  quotesExpected: expectQuotes.size,
  chaptersAttached: seenChapters.size,
  chaptersExpected: expectChapters.size,
  portraitsAttached: seenMedia.size,
  portraitsExpected: expectMedia.size,
  errors,
};
console.log(JSON.stringify(out, null, 2));
if (errors.length) process.exit(1);