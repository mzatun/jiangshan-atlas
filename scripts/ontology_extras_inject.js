#!/usr/bin/env node
/**
 * 把本体节点上的学术挂接数据（站内地图深链、原文摘录、维基文库卷次、人物画像）
 * 注入到「本体知识图谱工作台」生成的星云树 / 四视图 HTML 中。
 * 由 polish_world_tree.js 与 polish_four_view.js 共同调用。
 */
const STYLE_ID = 'academic-extras-style';
const DATA_ID = 'academic-extras-data';
const BOOT_ID = 'academic-extras-boot';

function payloadFromKb(kb) {
  const out = {};
  for (const n of kb.nodes || []) {
    const has = n.siteUrl || (n.quotes && n.quotes.length) || (n.sourceLinks && n.sourceLinks.length) || (n.portraits && n.portraits.length);
    if (!has) continue;
    out[n.id] = {
      t: n.label || '',
      u: n.siteUrl || '',
      l: n.siteLabel || '',
      q: (n.quotes || []).map(q => [q.key || '', q.text || '', q.source || '', q.url || '']),
      s: (n.sourceLinks || []).map(s => [s.book || '', s.chapter || '', s.url || '']),
      p: (n.portraits || []).map(p => [p.key || '', p.title || '', p.thumb || '', p.page || '', p.license || '', p.artist || '', p.entry || '']),
    };
  }
  return out;
}

const CSS = `
#acadExtra.acad-extra{margin-top:14px;display:flex;flex-direction:column;gap:10px;line-height:1.55}
.acad-site{display:inline-flex;align-items:center;gap:6px;align-self:flex-start;padding:8px 11px;border:1px solid var(--accent,#2f7fbf);border-radius:8px;background:var(--surface,rgba(128,128,128,.08));color:var(--accent,#2f7fbf);font-size:12px;font-weight:700;text-decoration:none}
.acad-site:hover{filter:brightness(1.08);text-decoration:underline}
.acad-sec-title{font-size:11px;font-weight:700;color:var(--text-muted,#777);margin-bottom:6px;letter-spacing:.02em}
.acad-quote{margin:0 0 8px;padding:8px 10px;border-left:3px solid var(--gold,#c7952e);background:var(--surface,rgba(128,128,128,.08));border-radius:0 8px 8px 0;font-size:12.5px;line-height:1.65;color:var(--text,inherit)}
.acad-quote-src{display:block;margin-top:4px;font-size:10.5px;color:var(--text-muted,#777)}
.acad-quote-src a{color:var(--accent,#2f7fbf);text-decoration:none}
.acad-src-list{display:flex;flex-wrap:wrap;gap:5px}
.acad-src{font-size:10.5px;padding:3px 7px;border:1px solid var(--border,rgba(128,128,128,.3));border-radius:6px;color:var(--text,inherit);text-decoration:none;background:var(--surface,rgba(128,128,128,.08))}
.acad-src:hover{border-color:var(--accent,#2f7fbf);color:var(--accent,#2f7fbf)}
.acad-ports{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:8px}
.acad-port{display:flex;flex-direction:column;gap:3px;text-decoration:none;color:var(--text,inherit);min-width:0}
.acad-port img{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:6px;border:1px solid var(--border,rgba(128,128,128,.3));background:var(--surface,rgba(128,128,128,.08));display:block}
.acad-port-name{font-size:10.5px;font-weight:700;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.acad-port-lic{font-size:9px;color:var(--text-muted,#777);line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.acad-details summary{cursor:pointer;font-size:11px;color:var(--text-muted,#777);font-weight:700;margin-bottom:6px;user-select:none}
.acad-details summary:hover{color:var(--accent,#2f7fbf)}
.acad-note{font-size:10px;color:var(--text-muted,#777);line-height:1.45;margin-top:5px}
`.trim();

function bootSource(mode) {
  const isNebula = mode === 'nebula';
  return `(function(){
  var X = window.__ATLAS_ACADEMIC_EXTRAS__ || {};
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function renderExtra(id){
    var x = X[id];
    if (!x) return '';
    var quotes = (x.q || []).map(function(a){
      return '<blockquote class="acad-quote">“' + esc(a[1]) + '”<span class="acad-quote-src">——' + esc(a[2]) + (a[3] ? ' · <a href="' + esc(a[3]) + '" target="_blank" rel="noopener">查看原典 ↗</a>' : '') + '</span></blockquote>';
    }).join('');
    var srcs = (x.s || []).map(function(a){
      return '<a class="acad-src" href="' + esc(a[2]) + '" target="_blank" rel="noopener" title="' + esc(a[0] + ' · ' + a[1]) + '">' + esc(a[0]) + (a[1] && a[1] !== '全书' ? ' · ' + esc(a[1]) : '') + '</a>';
    }).join('');
    var ports = (x.p || []).map(function(a){
      return '<a class="acad-port" href="' + esc(a[3]) + '" target="_blank" rel="noopener" title="' + esc(a[1] + ' · ' + a[4] + (a[5] ? ' · ' + a[5] : '')) + '"><img loading="lazy" src="' + esc(a[2]) + '" alt="' + esc(a[1] + '画像') + '"><span class="acad-port-name">' + esc(a[1]) + '</span><span class="acad-port-lic">' + esc(a[4] || '') + (a[5] ? ' · ' + esc(a[5]) : '') + '</span></a>';
    }).join('');
    var h = '<div class="acad-extra" id="acadExtra">';
    if (x.u) h += '<a class="acad-site" href="' + esc(x.u) + '" target="_blank" rel="noopener">' + esc(x.l || '打开站内地图') + ' ↗</a>';
    if (quotes) h += '<div><div class="acad-sec-title">原文摘录（' + x.q.length + '）</div>' + quotes + '</div>';
    if (ports) {
      var pBody = '<div class="acad-ports">' + ports + '</div><div class="acad-note">画像外链 Wikimedia Commons；署名与许可见原文件页，点击可核对。</div>';
      h += (x.p.length > 8)
        ? '<details class="acad-details"><summary>人物与史事画像（' + x.p.length + '）</summary>' + pBody + '</details>'
        : '<div><div class="acad-sec-title">人物与史事画像（' + x.p.length + '）</div>' + pBody + '</div>';
    }
    if (srcs) {
      var sBody = '<div class="acad-src-list">' + srcs + '</div><div class="acad-note">原典卷次链接维基文库；版本与句读以该页为准。</div>';
      h += (x.s.length > 10)
        ? '<details class="acad-details"><summary>原典卷次链接（' + x.s.length + '）</summary>' + sBody + '</details>'
        : '<div><div class="acad-sec-title">原典卷次链接（' + x.s.length + '）</div>' + sBody + '</div>';
    }
    h += '</div>';
    return h;
  }
  ${isNebula ? `
  var byTitle = {};
  Object.keys(X).forEach(function(id){ if (X[id].t) byTitle[X[id].t] = id; });
  function syncNebula(){
    var insp = document.getElementById('inspector');
    if (!insp || !insp.classList.contains('on')) return;
    var titleEl = document.getElementById('insTitle');
    var id = titleEl ? byTitle[(titleEl.textContent || '').trim()] : '';
    var old = document.getElementById('acadExtra');
    if (old && id && old.getAttribute('data-acad-id') === id) return;
    if (old && old.parentNode) old.parentNode.removeChild(old);
    if (!id) return;
    var box = insp.querySelector('.ins-body');
    if (!box) return;
    box.insertAdjacentHTML('beforeend', renderExtra(id));
    var el = document.getElementById('acadExtra');
    if (el) el.setAttribute('data-acad-id', id);
  }
  var inspEl = document.getElementById('inspector');
  if (inspEl) {
    new MutationObserver(syncNebula).observe(inspEl, {attributes:true, attributeFilter:['class'], childList:true, subtree:true, characterData:true});
    setTimeout(syncNebula, 0);
  }
  document.documentElement.setAttribute('data-acad-boot', 'nebula');` : `
  var byTitle = {};
  Object.keys(X).forEach(function(id){ if (X[id].t) byTitle[X[id].t] = id; });
  function syncFour(){
    var drawer = document.getElementById('detailDrawer');
    if (!drawer || !drawer.classList.contains('open')) return;
    var titleEl = document.getElementById('dTitle');
    var id = titleEl ? byTitle[(titleEl.textContent || '').trim()] : '';
    var old = document.getElementById('acadExtra');
    if (old && id && old.getAttribute('data-acad-id') === id) return;
    if (old && old.parentNode) old.parentNode.removeChild(old);
    if (!id) return;
    var box = document.getElementById('dBody');
    if (!box) return;
    box.insertAdjacentHTML('beforeend', renderExtra(id));
    var el = document.getElementById('acadExtra');
    if (el) el.setAttribute('data-acad-id', id);
  }
  var drEl = document.getElementById('detailDrawer');
  if (drEl) {
    new MutationObserver(syncFour).observe(drEl, {attributes:true, attributeFilter:['class'], childList:true, subtree:true, characterData:true});
    setTimeout(syncFour, 0);
  }
  document.documentElement.setAttribute('data-acad-boot', 'fourview');`}
})();`;
}

function injectAcademicExtras(html, kb, mode) {
  const payload = payloadFromKb(kb);
  const data = JSON.stringify(payload).replace(/</g, '\\u003c');
  const re = new RegExp(
    `\\s*<style id="${STYLE_ID}">[\\s\\S]*?<\\/style>\\n?|\\s*<script id="${DATA_ID}">[\\s\\S]*?<\\/script>\\n?|\\s*<script id="${BOOT_ID}">[\\s\\S]*?<\\/script>\\n?`,
    'g'
  );
  html = html.replace(re, '');
  html = html.replace('</head>', `<style id="${STYLE_ID}">${CSS}</style>\n</head>`);
  html = html.replace('</body>', `<script id="${DATA_ID}">window.__ATLAS_ACADEMIC_EXTRAS__=${data};</script>\n<script id="${BOOT_ID}">${bootSource(mode)}</script>\n</body>`);
  return { html, nodes: Object.keys(payload).length };
}

module.exports = { injectAcademicExtras, payloadFromKb };