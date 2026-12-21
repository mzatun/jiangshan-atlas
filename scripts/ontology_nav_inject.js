#!/usr/bin/env node
/**
 * 给本体可视化页面注入统一样式的「返回主站 / 版本对比」导航，便于主站 ↔ 世界树双向进入与 A/B 测试。
 * 支持三类页面：nebula（星云树）、fourview（本体四视图）、yggdrasil（附件 Yggdrasil 对比版）。
 * 后处理脚本可重复运行：按 id 清理旧块后再插入，不产生重复按钮。
 */
const YGGDRASIL_FILE = '%E6%B1%9F%E5%B1%B1%E6%97%B6%E5%BA%8F%20%C2%B7%20%E4%B8%AD%E5%8D%8E%E6%96%87%E6%98%8E%E4%B8%96%E7%95%8C%E6%A0%91.html';
const STYLE_ID = 'ontology-site-nav-style';

const STYLE = `<style id="${STYLE_ID}">
.ont-nav-group{display:inline-flex;align-items:center;gap:6px}
.ont-nav-group .icon-btn{text-decoration:none}
.ont-nav-short{display:none}
.topbar .progress-pill{white-space:nowrap;flex-shrink:0}
@media (max-width:1180px){.ont-nav-full{display:none}.ont-nav-short{display:inline}}
@media (max-width:1180px){.topbar .brand-txt .sub{display:none}.topbar .progress-pill{display:none}}
@media (max-width:1360px){
  body:has(.mastery-pill) .topbar{height:auto;flex-wrap:wrap;padding:8px 12px;row-gap:6px}
  body:has(.mastery-pill) .topbar-right{width:100%;margin-left:0}
  body:has(.mastery-pill) .ver-badge{display:none}
  body:has(.mastery-pill) .search-wrap{flex:1;width:auto;min-width:140px}
  body:has(.mastery-pill) .mastery-pill{display:none}
}
@media (max-width:900px){
  .ont-nav-group{gap:4px}
  .ont-nav-group .icon-btn{padding:0 8px}
  body:has(.mastery-pill) .topbar{padding:8px 10px}
}
</style>`;

const link = (href, icon, full, short, title) =>
  `<a class="icon-btn ont-nav-btn" href="${href}" title="${title}" aria-label="${title}"><span aria-hidden="true">${icon}</span><span class="ont-nav-full">${full}</span><span class="ont-nav-short">${short}</span></a>`;

const NAV = {
  nebula: [
    link('../index.html', '🗺️', '返回主站', '主站', '返回江山时序主站地图'),
    link(YGGDRASIL_FILE, '🌌', 'Yggdrasil 对比版', '对比', '切换到 Yggdrasil 世界树版本（A/B 对比测试）'),
  ],
  fourview: [
    link('../index.html', '🗺️', '返回主站', '主站', '返回江山时序主站地图'),
    link('zhonghua-world-tree-nebula.html', '✨', '星云树', '星云树', '打开中华文明时序世界树 · 星云图'),
    link(YGGDRASIL_FILE, '🌳', 'Yggdrasil 对比版', '对比', '切换到 Yggdrasil 世界树版本（A/B 对比测试）'),
  ],
  yggdrasil: [
    link('../index.html', '🗺️', '返回主站', '主站', '返回江山时序主站地图'),
    link('zhonghua-world-tree-nebula.html', '✨', '星云树对比版', '星云树', '切换到 80 节点星云树版本（A/B 对比测试）'),
    link('zhonghua-civilization-four-view.html', '🧭', '本体四视图', '四视图', '打开中华文明时序本体论四视图'),
  ],
};

const INSERT_BEFORE = {
  nebula: '<button class="icon-btn" id="themeBtn" title="切换明亮 / 暗黑风格">',
  fourview: '<button class="icon-btn" id="btnTheme" title="切换明亮 / 暗黑主题">',
};

function stripStyle(html) {
  return html.replace(new RegExp(`<style id="${STYLE_ID}">[\\s\\S]*?<\\/style>\\n?`, 'g'), '');
}

function injectOntologyNav(html, page) {
  const links = NAV[page];
  if (!links) throw new Error(`unknown nav page: ${page}`);
  html = stripStyle(html);

  let inserted = false;
  const group = `<span class="ont-nav-group" id="ontology-site-nav">${links.join('')}</span>`;
  const existingRe = /<span class="ont-nav-group" id="ontology-site-nav">[\s\S]*?<\/span>(?=\s*<button)/;

  if (existingRe.test(html)) {
    // 已有导航组：原地更新链接文本与目标，保持幂等
    html = html.replace(existingRe, group);
    inserted = true;
  } else if (page === 'yggdrasil') {
    const anchorRe = /<a class="icon-btn" href="https:\/\/mzatun\.github\.io\/jiangshan-atlas\/"[^>]*>[\s\S]*?<\/a>/;
    if (anchorRe.test(html)) {
      html = html.replace(anchorRe, group);
      inserted = true;
    }
  } else {
    const marker = INSERT_BEFORE[page];
    if (html.includes(marker)) {
      html = html.replace(marker, `${group}\n    ${marker}`);
      inserted = true;
    }
  }

  html = html.replace('</head>', `${STYLE}\n</head>`);
  return { html, inserted };
}

module.exports = { injectOntologyNav, YGGDRASIL_FILE };