#!/usr/bin/env node
/**
 * 对附件导入的 Yggdrasil 版世界树（ontology/江山时序 · 中华文明世界树.html）做导航后处理：
 * 1) 把原先指向线上绝对地址的「原站」链接改为相对路径「返回主站」，本地/线上均可直接返回；
 * 2) 增加星云树版与本体四视图入口，便于两版世界树 A/B 对比测试。
 * 用法：node scripts/polish_yggdrasil.js
 */
const fs = require('fs');
const path = require('path');
const { injectOntologyNav, YGGDRASIL_FILE } = require('./ontology_nav_inject.js');

const ROOT = path.resolve(__dirname, '..');
const FILE = path.join(ROOT, 'ontology', decodeURIComponent(YGGDRASIL_FILE));
let html = fs.readFileSync(FILE, 'utf8');
const nav = injectOntologyNav(html, 'yggdrasil');
html = nav.html;
if (!nav.inserted) throw new Error('未找到 Yggdrasil 页的「原站」按钮，导航插入失败');
fs.writeFileSync(FILE, html, 'utf8');
console.log(JSON.stringify({ file: path.relative(ROOT, FILE), bytes: Buffer.byteLength(html), nav: nav.inserted }, null, 2));