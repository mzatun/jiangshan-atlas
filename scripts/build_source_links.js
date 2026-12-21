#!/usr/bin/env node
/**
 * 生成「史源卷次 → 维基文库页面」链接索引。
 *
 * 输入：
 *   js/milestone_sources.js   （由 scripts/audit_sources.js --fix 生成，记录每件大事引用的书名与卷次）
 *   data/sources/works.json   （45 部史籍书目，含维基文库书目主页 URL）
 * 输出：
 *   js/milestone_source_links.js  （运行时按需懒加载：window.ATLAS_SOURCE_LINKS）
 *   data/teaching/wikisource_links.json（审计明细）
 *
 * 原理：对每部有维基文库主页的书，用 allpages API 列出书目主页下所有「卷X」子页面
 * （同时尝试「书名」与「书名 (維基文庫點校本)」两种前缀），把卷次归一化后建立映射。
 * 若某卷未收录子页（如《唐大和上東征傳》），运行时退回到书目主页链接。
 *
 * 用法：node scripts/build_source_links.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const UA = 'JiangshanAtlasTeaching/1.0 (https://mzatun.github.io/jiangshan-atlas/; mzatun@qq.com)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CURL_BIN = process.platform === 'win32' ? 'curl.exe' : 'curl';
const PROXY = process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy || '';

function httpGetText(url) {
  // Prefer system curl: it works on hosts where Node's https cannot reach Wikimedia directly.
  // Pass the proxy explicitly (curl reads env vars too, but explicit --proxy avoids case issues).
  const args = ['-sS', '--max-time', '25', '-A', UA];
  if (PROXY) args.push('--proxy', PROXY);
  args.push(url);
  return execFileSync(CURL_BIN, args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

async function getJson(url, tries = 2) {
  let lastErr = null;
  for (let i = 0; i < tries; i++) {
    try {
      const txt = httpGetText(url);
      return JSON.parse(txt);
    } catch (e) {
      lastErr = e;
      await sleep(500 * (i + 1));
    }
  }
  throw lastErr || new Error('request failed: ' + url);
}

function normChapter(ch) {
  const s = String(ch || '').replace(/^卷/, '').trim();
  if (!s) return '';
  const mnum = s.match(/^(\d+)([上下中]?)$/);
  if (mnum) return 'n:' + parseInt(mnum[1], 10) + (mnum[2] || '');
  const cn = { 一: '1', 二: '2', 三: '3', 四: '4', 五: '5', 六: '6', 七: '7', 八: '8', 九: '9', 十: '10', 十一: '11', 十二: '12' };
  if (cn[s]) return 'n:' + cn[s];
  return 'raw:' + s;
}

function pageNorm(suffix) {
  const s = suffix.replace(/^.*\//, '').replace(/^卷/, '').trim();
  const m = s.match(/^0*(\d+)([上下中]?)$/);
  if (m) return 'n:' + parseInt(m[1], 10) + (m[2] || '');
  return normChapter('卷' + s);
}

async function listSubpages(prefix) {
  const out = [];
  let cont = '';
  for (let i = 0; i < 6; i++) {
    const u =
      'https://zh.wikisource.org/w/api.php?action=query&list=allpages&apprefix=' +
      encodeURIComponent(prefix) +
      '&aplimit=500&apnamespace=0&format=json' +
      (cont ? '&apcontinue=' + encodeURIComponent(cont) : '');
    const j = await getJson(u);
    out.push(...((j.query && j.query.allpages) || []).map((x) => x.title));
    if (j.continue && j.continue.apcontinue) {
      cont = j.continue.apcontinue;
      await sleep(150);
    } else break;
  }
  return out;
}

async function main() {
  const srcText = fs.readFileSync(path.join(ROOT, 'js/milestone_sources.js'), 'utf8');
  const srcData = JSON.parse(srcText.slice(srcText.indexOf('{'), srcText.lastIndexOf('}') + 1));
  const titles = new Map(); // title -> Set(chapter)
  for (const groups of Object.values(srcData)) {
    for (const [t, chs] of groups) {
      if (!titles.has(t)) titles.set(t, new Set());
      (chs || []).forEach((c) => titles.get(t).add(c));
    }
  }
  const works = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/sources/works.json'), 'utf8'));
  const byTitle = {};
  for (const [id, w] of Object.entries(works)) {
    const mm = String(w.zh || '').match(/《([^》]+)》/);
    byTitle[mm ? mm[1] : w.zh] = { id, w };
  }

  const runtime = {};
  const report = { generated_at: new Date().toISOString(), source: 'zh.wikisource.org allpages API', works: {} };
  let totalChapters = 0;
  let matchedChapters = 0;

  for (const [t, chs] of [...titles.entries()].sort((a, b) => b[1].size - a[1].size)) {
    const hit = byTitle[t];
    const w = hit && hit.w;
    const url = (w && w.url) || '';
    const entry = { work_id: hit ? hit.id : null, wikisource: url, chapters_requested: chs.size, matched: 0, missing: [] };
    totalChapters += chs.size;
    if (!url.includes('zh.wikisource.org/wiki/')) {
      report.works[t] = entry;
      console.log(t, '→ 非维基文库书目，跳过链接解析');
      continue;
    }
    const base = decodeURIComponent(url.split('/wiki/')[1]);
    const variants = [base, base + ' (維基文庫點校本)'];
    let pages = [];
    for (const v of variants) {
      pages = pages.concat(await listSubpages(v + '/'));
      await sleep(180);
    }
    const map = new Map();
    for (const p of pages) {
      const key = pageNorm(p.split('/').slice(1).join('/'));
      if (key && !map.has(key)) map.set(key, p);
    }
    const chapters = {};
    for (const ch of chs) {
      const k = normChapter(ch);
      const page = k && map.get(k);
      if (page) {
        chapters[ch] = page;
        entry.matched++;
        matchedChapters++;
      } else {
        entry.missing.push(ch);
      }
    }
    runtime[t] = {
      base,
      baseUrl: 'https://zh.wikisource.org/wiki/' + base.split('/').map(encodeURIComponent).join('/'),
      chapters,
    };
    report.works[t] = entry;
    console.log(`${t} → 子页 ${pages.length}，匹配 ${entry.matched}/${chs.size}` + (entry.missing.length ? `，未匹配：${entry.missing.join('、')}` : ''));
  }

  report.chapters_requested = totalChapters;
  report.chapters_matched = matchedChapters;

  const banner = `// 自动生成：scripts/build_source_links.js（勿手改）。数据源：zh.wikisource.org allpages API。\n// 键为《书名》标题（与 js/milestone_sources.js 一致），chapters 把「卷X」映射到维基文库页面标题。\n`;
  fs.writeFileSync(path.join(ROOT, 'js/milestone_source_links.js'), banner + 'window.ATLAS_SOURCE_LINKS = ' + JSON.stringify(runtime) + ';\n', 'utf8');
  fs.writeFileSync(path.join(ROOT, 'data/teaching/wikisource_links.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log(`\n完成：卷次匹配 ${matchedChapters}/${totalChapters}，书名 ${Object.keys(runtime).length}/${titles.size}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});