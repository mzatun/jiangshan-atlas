#!/usr/bin/env node
/**
 * 由 data/media/person_media_source.json 生成运行时画像数据 js/person_media.js。
 *
 * person_media_source.json 为人工审阅后的外链素材清单（只存维基百科条目链接、维基共享资源缩略图 URL
 * 与许可/作者元数据，不把任何图片文件下载进仓库）。重新抓取可用 scripts/fetch_person_media.ps1（见 README）。
 * 输出：js/person_media.js -> window.ATLAS_PERSON_MEDIA
 *      data/media/person_media_stats.json（供 cite.html 统计及审计）
 */
'use strict';

const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');

function main() {
  const srcPath = path.join(ROOT, 'data/media/person_media_source.json');
  const src = JSON.parse(fs.readFileSync(srcPath, 'utf8'));
  const runtime = {};
  const stats = {
    generated_at: new Date().toISOString(),
    entries: 0,
    with_wiki_page: 0,
    with_image: 0,
    licenses: {},
    people_with_image: 0,
    stories_with_image: 0,
    relic_with_image: 0,
    no_image_keys: [],
  };
  for (const key of Object.keys(src)) {
    const r = src[key];
    const out = {};
    if (r.title && r.url) {
      out.t = r.title;
      out.u = r.url;
      stats.with_wiki_page++;
    }
    if (r.img && r.img.thumb) {
      const thumb = String(r.img.thumb).split('?')[0];
      out.i = {
        t: thumb,
        f: r.img.file || '',
        l: r.img.lic || '',
        a: r.img.artist || '',
        d: r.img.desc || '',
        w: r.img.w || 0,
        h: r.img.h || 0,
      };
      stats.with_image++;
      stats.licenses[out.i.l || '(unspecified)'] = (stats.licenses[out.i.l || '(unspecified)'] || 0) + 1;
      if (r.isStory) stats.stories_with_image++;
      else if (r.isRelic) stats.relic_with_image++;
      else stats.people_with_image++;
    } else {
      stats.no_image_keys.push(key);
    }
    if (out.t || out.i) runtime[key] = out;
    stats.entries++;
  }
  fs.writeFileSync(
    path.join(ROOT, 'js/person_media.js'),
    '// 自动生成：scripts/build_person_media.js（数据源 data/media/person_media_source.json，勿手改）。\n' +
      '// 仅存外链：维基百科条目与维基共享资源缩略图 URL（不下载图片），许可与作者见各条 l / a 字段。\n' +
      'window.ATLAS_PERSON_MEDIA = ' +
      JSON.stringify(runtime) +
      ';\n',
    'utf8'
  );
  fs.writeFileSync(path.join(ROOT, 'data/media/person_media_stats.json'), JSON.stringify(stats, null, 2) + '\n', 'utf8');
  console.log('entries', stats.entries, 'wiki pages', stats.with_wiki_page, 'images', stats.with_image, 'no-image', stats.no_image_keys.length);
  console.log('licenses', JSON.stringify(stats.licenses));
}

main();