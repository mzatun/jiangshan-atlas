#!/usr/bin/env node
/**
 * 对 ontology-kmap-studio 生成的星云树 HTML 做「时序世界树」版式后处理：
 * 1) 重算 tree-data 的 tx/ty 为向上生长的四层世界树坐标；
 * 2) 重算 x3/y3/z3 为根在下、纪元环绕、朝代与文明节点成冠的 3D 星云坐标；
 * 3) 将模板残留的通用课程文案替换为文明史/史料研读文案。
 * 用法：node scripts/polish_world_tree.js
 */
const fs = require('fs');
const path = require('path');
const { injectAcademicExtras } = require('./ontology_extras_inject.js');
const { injectOntologyNav } = require('./ontology_nav_inject.js');

const ROOT = path.resolve(__dirname, '..');
const FILE = path.join(ROOT, 'ontology', 'zhonghua-world-tree-nebula.html');
let html = fs.readFileSync(FILE, 'utf8');

const m = html.match(/<script id="tree-data" type="application\/json">([\s\S]*?)<\/script>/);
if (!m) throw new Error('tree-data script not found');
const data = JSON.parse(m[1]);
const nodes = data.nodes;
// 模板的 nodenextInspector 以数组方式遍历 n.ev（勾选证据项）；生成器默认写入的是「 / 」分隔字符串，
// 这里统一转为数组，避免点击节点后 renderInspector 在 n.ev.map 处抛错、侧栏打不开。
for (const n of nodes) {
  if (typeof n.ev === 'string') n.ev = n.ev.split(' / ').map(s => s.trim()).filter(Boolean);
  if (!Array.isArray(n.ev)) n.ev = [];
}
const byIdx = Object.fromEntries(nodes.map(n => [n.idx, n]));
const childrenOf = (idx) => nodes.filter(n => n.parent === idx).map(n => n.idx);

const root = nodes.find(n => n.tier === 0);
const eras = nodes.filter(n => n.tier === 1).sort((a, b) => a.g - b.g);
const dyns = nodes.filter(n => n.tier === 2);
const leaves = nodes.filter(n => n.tier === 3);

// ---------- 2D 向上生长的世界树 ----------
const leafOrder = [];
for (const era of eras) {
  const eraDyns = childrenOf(era.idx).map(i => byIdx[i]).sort((a, b) => a.idx - b.idx);
  for (const dyn of eraDyns) {
    const dynLeaves = childrenOf(dyn.idx).map(i => byIdx[i]).sort((a, b) => a.idx - b.idx);
    dyn._leafIds = dynLeaves.map(l => l.idx);
    leafOrder.push(...dynLeaves);
  }
}
const X_MIN = -620, X_MAX = 620;
const leafX = new Map();
leafOrder.forEach((leaf, i) => {
  const x = X_MIN + (X_MAX - X_MIN) * (leafOrder.length === 1 ? 0.5 : i / (leafOrder.length - 1));
  leafX.set(leaf.idx, x);
  // 树冠：叶节点在顶部形成有起伏的弧形冠层
  const arc = 1 - Math.pow(Math.abs(x) / 720, 2); // 中间略高、两翼略低
  const ripple = ((i * 17 + leaf.g * 5) % 5) * 12;
  leaf.tx = +x.toFixed(1);
  leaf.ty = +(-350 - arc * 34 - ripple).toFixed(1);
});

// 朝代：位于其叶节点上方居中，左右相邻朝代轻微错层，避免标签互压
for (const era of eras) {
  const eraDyns = childrenOf(era.idx).map(i => byIdx[i]).sort((a, b) => a.idx - b.idx);
  eraDyns.forEach((dyn, k) => {
    const xs = dyn._leafIds.map(i => leafX.get(i));
    dyn.tx = +(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1);
    dyn.ty = +(20 - (k % 2) * 48).toFixed(1);
  });
  const dxs = eraDyns.map(d => d.tx);
  era.tx = +(dxs.reduce((a, b) => a + b, 0) / dxs.length).toFixed(1);
  // 扇形树干：中间纪元略高、两翼略低
  era.ty = +(205 + Math.abs(era.tx) / 620 * 55).toFixed(1);
}
root.tx = 0;
root.ty = 560;

// ---------- 3D 星云 / 世界树 ----------
root.x3 = 0; root.y3 = -320; root.z3 = 0;
const eraAngles = new Map();
eras.forEach((era, i) => {
  const ang = -Math.PI / 2 + i * (2 * Math.PI / eras.length);
  eraAngles.set(era.idx, ang);
  const R = 245;
  era.x3 = +(R * Math.cos(ang)).toFixed(1);
  era.z3 = +(R * Math.sin(ang)).toFixed(1);
  era.y3 = +(-75 + (i % 2) * 26).toFixed(1);
});
let leaf3d = 0;
for (const era of eras) {
  const eraAng = eraAngles.get(era.idx);
  const eraDyns = childrenOf(era.idx).map(i => byIdx[i]).sort((a, b) => a.idx - b.idx);
  eraDyns.forEach((dyn, k) => {
    const n = eraDyns.length;
    const ang = eraAng + (n === 1 ? 0 : (k - (n - 1) / 2) * 0.42);
    const R = 185;
    dyn.x3 = +(R * Math.cos(ang)).toFixed(1);
    dyn.z3 = +(R * Math.sin(ang)).toFixed(1);
    dyn.y3 = +(88 + (k % 2) * 34).toFixed(1);
    const dynLeaves = childrenOf(dyn.idx).map(i => byIdx[i]).sort((a, b) => a.idx - b.idx);
    dynLeaves.forEach((leaf, j) => {
      const mm = dynLeaves.length;
      const la = ang + (mm === 1 ? 0 : (j - (mm - 1) / 2) * 0.19);
      const LR = 262 + (j % 3) * 18;
      leaf.x3 = +(LR * Math.cos(la)).toFixed(1);
      leaf.z3 = +(LR * Math.sin(la)).toFixed(1);
      leaf.y3 = +(228 + ((leaf3d * 11) % 5) * 15).toFixed(1);
      leaf3d++;
    });
  });
}

const newJson = JSON.stringify(data).replace(/<\//g, '<\\/');
html = html.replace(m[0], `<script id="tree-data" type="application/json">${newJson}</script>`);

// ---------- 模板通用课程文案 → 文明史 / 史料研读文案 ----------
const COPY = [
  ['const activeGroups = new Set([0, 1, 2, 3]);', 'const activeGroups = new Set(GROUPS.map((_, i) => i));'],
  ['activeGroups.clear(); [0,1,2,3].forEach(i => activeGroups.add(i));', 'activeGroups.clear(); GROUPS.forEach((_, i) => activeGroups.add(i));'],
  ['🌳 成长知识树', '🌳 文明历史树'],
  ['课程领域 · 点击显隐', '历史时期 · 点击显隐'],
  ['学习阶段筛选', '证据形态筛选'],
  ['点亮状态筛选', '研读状态筛选'],
  ['推荐点亮路线', '推荐探究路线'],
  ['下一颗推荐点亮', '下一颗推荐研读'],
  ['知识树结构化检索卡片库', '文明节点结构化检索卡片库'],
  ['✨ 推荐下一颗', '✨ 推荐下一节点'],
  ['🌳 返回知识树', '🌳 返回文明历史树'],
  ['✨ 点亮此知识节点', '✨ 点亮此文明节点'],
  ['核心定义与工程定位', '核心定义与历史定位'],
  ['随堂质询与自测提问', '探究问题与自测'],
  ['点亮掌握判据（勾选自检）', '史料与要点核查（勾选自检）'],
  ['直接前置知识（构建基础）', '直接前置节点（历时脉络）'],
  ['点亮后解锁（后续进阶）', '点亮后延伸（后世脉络）'],
  ['跨课程逻辑闭环连线', '跨纪元文明关联线'],
  ['⇄ 跨课闭环线', '⇄ 跨纪元关联线'],
  ['⚡ 下一颗可点亮', '⚡ 下一颗可研读'],
  ['title="查看点亮档案与学习勋章"', 'title="查看文明研读档案与徽章"'],
  ['✨ 我的中华文明时序世界树知识树点亮档案', '✨ 我的中华文明时序世界树研读档案'],
  ['🌟 演示点亮主干', '🌟 演示点亮文明主干'],
  ['✨ 已点亮「', '✨ 已研读「'],
  ['已取消点亮「', '已取消研读「'],
  ['导出个人点亮档案 JSON', '导出个人研读档案 JSON'],
  ['点亮档案.json', '研读档案.json'],
  ['（点击可取消）', '（点击可取消）'],
];
const changed = [];
for (const [from, to] of COPY) {
  if (html.includes(from)) { html = html.split(from).join(to); changed.push(from.slice(0, 18)); }
}
// ---------- 默认收起侧栏：让世界树全景在首屏完整可见（可点「检索与筛选」展开） ----------
const boot = '<script>(function(){var st=document.createElement("style");st.textContent="#sidebar.collapsed{transform:translateX(-460px)!important;opacity:0!important;visibility:hidden!important;pointer-events:none!important}";document.head.appendChild(st);var s=document.getElementById("sidebar");if(s)s.classList.add("collapsed");var b=document.getElementById("sbOpenBtn");if(b)b.classList.add("show");var m=document.getElementById("matrixView");if(m)m.classList.add("wide");})();<\/script>';
if (!html.includes('id="worldtree-boot"')) {
  html = html.replace('</body>', `${boot.replace('<script>', '<script id="worldtree-boot">')}</body>`);
}

// ---------- 注入学术挂接：站内深链、原文摘录、维基文库卷次、人物画像 ----------
const KB = JSON.parse(fs.readFileSync(path.join(ROOT, 'ontology', 'zhonghua-civilization-kb.json'), 'utf8'));
const injected = injectAcademicExtras(html, KB, 'nebula');
html = injected.html;

// ---------- 注入「返回主站 / Yggdrasil 对比版」导航 ----------
const nav = injectOntologyNav(html, 'nebula');
html = nav.html;

fs.writeFileSync(FILE, html, 'utf8');
console.log(JSON.stringify({ file: path.relative(ROOT, FILE), bytes: Buffer.byteLength(html), leafOrder: leafOrder.length, replacements: changed.length, extrasNodes: injected.nodes, nav: nav.inserted }, null, 2));