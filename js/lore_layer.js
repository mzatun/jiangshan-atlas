/**
 * Teaching Feature Pins Layer (教学专题标记层 · 人物 / 史事 / 国器)
 * Renders clickable map pins for profiles alive in the current year:
 *   - 人物标记: circular surname seal -> opens the Person Chronicle card (portrait + sources)
 *   - 史事国器: square seal (史 / 器) -> opens the Storyline / Relic card
 * Lazily loaded on first toggle, attaches methods onto HistoricalAtlasController.
 */
(function () {
  'use strict';

  let HistoricalAtlasController = null;

  class AtlasLoreLayerMixin {
    _lorePinAnchor(events, year) {
      if (!Array.isArray(events) || !events.length) return null;
      let best = null;
      let bestScore = Infinity;
      for (let i = 0; i < events.length; i++) {
        const ev = events[i];
        if (!ev || !Array.isArray(ev.coord) || ev.coord.length < 2) continue;
        const lng = Number(ev.coord[0]);
        const lat = Number(ev.coord[1]);
        if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
        const dy = Number(ev.year) - year;
        // Anchor at the documented event closest to the current year (past preferred on ties).
        const score = Math.abs(dy) * 2 + (dy > 0 ? 0.5 : 0);
        if (score < bestScore) {
          bestScore = score;
          best = { ev, idx: i };
        }
      }
      return best;
    }

    _placeLorePin(x, y, occupied) {
      const tooClose = (px, py) =>
        occupied.some(([ox, oy, r]) => Math.hypot(px - ox, py - oy) < r);
      let px = x;
      let py = y;
      if (tooClose(px, py)) {
        // Fan markers around crowded sites (upward first, then clockwise/counter-clockwise).
        const dirs = [
          -Math.PI / 2, -Math.PI / 6, -5 * Math.PI / 6, 0, Math.PI,
          -Math.PI / 3, -2 * Math.PI / 3, Math.PI / 6, 5 * Math.PI / 6,
          Math.PI / 2, Math.PI / 3, 2 * Math.PI / 3,
        ];
        for (let ring = 1; ring <= 2 && px === x && py === y; ring++) {
          const rr = 20 * ring;
          for (const a of dirs) {
            const nx = x + Math.cos(a) * rr;
            const ny = y + Math.sin(a) * rr;
            if (!tooClose(nx, ny)) {
              px = nx;
              py = ny;
              break;
            }
          }
        }
      }
      occupied.push([px, py, 23]);
      return [px, py];
    }

    _renderLorePins(dynasty) {
      const grp = this._id('grp-lore-pins');
      if (!grp) return;
      const chkP = this._id('chk-lore-persons');
      const chkT = this._id('chk-lore-topics');
      const showP = Boolean(chkP && chkP.checked);
      const showT = Boolean(chkT && chkT.checked);
      grp.innerHTML = '';
      grp.classList.add('is-hidden');
      const year = this.year;
      const profiles = HistoricalAtlasController.PERSON_PROFILES || [];
      const people = [];
      const topics = [];
      for (const p of profiles) {
        const span = p && p.span;
        if (!span || year < span[0] || year > span[1]) continue;
        if (p.isStory || p.isRelic) topics.push(p);
        else people.push(p);
      }
      const cntP = this._id('cnt-lore-persons');
      const cntT = this._id('cnt-lore-topics');
      if (cntP) cntP.textContent = people.length ? String(people.length) : '';
      if (cntT) cntT.textContent = topics.length ? String(topics.length) : '';
      if (!dynasty || !Array.isArray(dynasty.milestones)) return;
      if (this.activePerson || this.challenge) return;
      if (!showP && !showT) return;
      if (typeof this._collectPersonEvents !== 'function') return;
      grp.classList.remove('is-hidden');
      const en = this.locale === 'en';
      const occupied = [];
      if (this.grpMilestones && this.grpMilestones.querySelectorAll) {
        this.grpMilestones.querySelectorAll('.milestone-pin:not(.is-secondary-pin)').forEach((n) => {
          const mx = parseFloat(n.getAttribute('data-x'));
          const my = parseFloat(n.getAttribute('data-y'));
          if (Number.isFinite(mx) && Number.isFinite(my)) occupied.push([mx, my, 14]);
        });
      }
      const items = [];
      if (showP) people.forEach((p) => items.push({ p, topic: false }));
      if (showT) topics.forEach((p) => items.push({ p, topic: true }));
      items.sort((a, b) => {
        if (a.topic !== b.topic) return a.topic ? 1 : -1;
        return String(a.p.zh || '').localeCompare(String(b.p.zh || ''));
      });
      let shownP = 0;
      let shownT = 0;
      for (const it of items) {
        const p = it.p;
        const anchor = this._lorePinAnchor(this._collectPersonEvents(p), year);
        if (!anchor) continue;
        const lng = Number(anchor.ev.coord[0]);
        const lat = Number(anchor.ev.coord[1]);
        const screen = this.projector && this.projector.toScreen ? this.projector.toScreen(lng, lat) : null;
        if (!Array.isArray(screen) || !Number.isFinite(screen[0]) || !Number.isFinite(screen[1])) continue;
        const pos = this._placeLorePin(screen[0], screen[1], occupied);
        const x = pos[0];
        const y = pos[1];
        const label = en ? p.en || p.zh || p.key : p.zh || p.en || p.key;
        const kind = it.topic
          ? p.isRelic
            ? en ? 'Relic · ' : '国器 · '
            : en ? 'Story · ' : '史事 · '
          : en ? 'Biography · ' : '人物小传 · ';
        const pin = this._svgNode(
          'g',
          {
            class: 'lore-pin' + (it.topic ? ' is-topic' : ''),
            transform: `translate(${x.toFixed(1)},${y.toFixed(1)})`,
            'data-key': p.key,
            'data-x': x.toFixed(1),
            'data-y': y.toFixed(1),
            role: 'button',
            tabindex: '0',
            'aria-label': kind + label,
          },
          grp
        );
        const title = this._svgNode('title', {}, pin);
        title.textContent = kind + label + (en ? ' (click to open)' : '（点击查看）');
        if (it.topic) {
          this._svgNode('rect', { class: 'lp-badge', x: -8, y: -8, width: 16, height: 16, rx: 3.2 }, pin);
          const glyph = this._svgNode('text', { class: 'lp-glyph', x: 0, y: 0.6 }, pin);
          glyph.textContent = p.isRelic ? '器' : '史';
          shownT += 1;
        } else {
          this._svgNode('circle', { class: 'lp-badge', cx: 0, cy: 0, r: 8.4 }, pin);
          const glyph = this._svgNode('text', { class: 'lp-glyph', x: 0, y: 0.5 }, pin);
          glyph.textContent = String(p.zh || '?').slice(0, 1);
          shownP += 1;
        }
        const nameEl = this._svgNode('text', { class: 'lp-name', x: 12.5, y: 3.8 }, pin);
        nameEl.textContent = label;
        const open = (ev) => {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          if (ev && ev.preventDefault) ev.preventDefault();
          this._openPerson(p.key, anchor.idx);
        };
        pin.addEventListener('click', open);
        pin.addEventListener('pointerdown', (ev) => {
          if (ev && ev.stopPropagation) ev.stopPropagation();
        });
        pin.addEventListener('keydown', (ev) => {
          if (ev && (ev.key === 'Enter' || ev.key === ' ')) open(ev);
        });
      }
      if (cntP) cntP.textContent = shownP ? String(shownP) : '';
      if (cntT) cntT.textContent = shownT ? String(shownT) : '';
      if (typeof this._rescaleSvgTypography === 'function') this._rescaleSvgTypography();
    }
  }

  function install(Ctrl) {
    HistoricalAtlasController = Ctrl;
    Ctrl._extendPrototype(AtlasLoreLayerMixin);
  }

  if (typeof window === 'undefined') return;
  const readyCtrl = window.HistoricalAtlasController;
  if (readyCtrl && typeof readyCtrl._extendPrototype === 'function') {
    install(readyCtrl);
  } else {
    (window.__ATLAS_MIXINS = window.__ATLAS_MIXINS || []).push(install);
  }
})();