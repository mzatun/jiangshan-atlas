#!/usr/bin/env node
/**
 * 对 ontology-kmap-studio 生成的四视图 HTML 做文明史语义微调，并在首屏自动执行「适应居中」。
 * 用法：node scripts/polish_four_view.js
 */
const fs = require('fs');
const path = require('path');
const { injectAcademicExtras } = require('./ontology_extras_inject.js');
const { injectOntologyNav } = require('./ontology_nav_inject.js');
const ROOT = path.resolve(__dirname, '..');
const FILE = path.join(ROOT, 'ontology', 'zhonghua-civilization-four-view.html');
let html = fs.readFileSync(FILE, 'utf8');
const COPY = [
  ['📊 能力矩阵', '📊 文明矩阵'],
  ['🗺️ 学习路线', '🗺️ 探究路线'],
  ['仅主群 (L2)', '仅纪元 (L2)'],
  ['专题骨架 (L3 · 推荐)', '朝代骨架 (L3 · 推荐)'],
  ['L1–L3 专题骨架', 'L1–L3 时序骨架'],
  ['点亮此知识点', '点亮此文明节点'],
  ['个知识点', '个文明节点'],
  ['象限全部知识点', '象限全部文明节点'],
  ['V3.1 舒朗四视图', 'V3.1 中华文明时序知识本体'],
];
let replaced = 0;
for (const [a, b] of COPY) {
  if (html.includes(a)) { html = html.split(a).join(b); replaced++; }
}
const boot = '<script id="fourview-fit-boot">(function(){function fit(){try{var b=document.getElementById("tFitBtn");if(b)b.click();}catch(e){}}if(document.readyState==="complete"){setTimeout(fit,120);}else{window.addEventListener("load",function(){setTimeout(fit,120);});}setTimeout(fit,420);})();</script>';
if (!html.includes('id="fourview-fit-boot"')) html = html.replace('</body>', boot + '</body>');
// ---------- 注入学术挂接：站内深链、原文摘录、维基文库卷次、人物画像 ----------
const KB = JSON.parse(fs.readFileSync(path.join(ROOT, 'ontology', 'zhonghua-civilization-kb.json'), 'utf8'));
const injected = injectAcademicExtras(html, KB, 'fourview');
html = injected.html;

// ---------- 注入「返回主站 / 星云树 / Yggdrasil 对比版」导航 ----------
const nav = injectOntologyNav(html, 'fourview');
html = nav.html;

fs.writeFileSync(FILE, html, 'utf8');
console.log(JSON.stringify({ file: path.relative(ROOT, FILE), bytes: Buffer.byteLength(html), replacements: replaced, extrasNodes: injected.nodes, nav: nav.inserted }, null, 2));