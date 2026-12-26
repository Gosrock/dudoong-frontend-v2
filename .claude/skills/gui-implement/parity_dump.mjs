// 실제 화면의 글자 · 상자 · 아이콘 값을 뽑는다(SKILL.md ⑥ "값으로 잰다"). 값은 parity.py diff가 읽는다.
//   node .claude/skills/gui-implement/parity_dump.mjs <url> <figma-node> --out <dir> [--width 390] [--height 844]
//        [--login] [--click <선택자>]… [--root <선택자>]
// --login  가짜 백엔드 로그인(/api/__mock/login)을 먼저 연다 · --click  차례로 누른다(시트 · 메뉴를 연 상태)
// --root   그 요소의 왼쪽 위를 원점으로(프레임이 시트나 카드 하나일 때)
import fs from 'node:fs';
import { parseArgs } from 'node:util';

import { chromium } from '@playwright/test';

const { values: v, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: 'string' },
    width: { type: 'string', default: '390' },
    height: { type: 'string' },
    login: { type: 'boolean', default: false },
    click: { type: 'string', multiple: true, default: [] },
    root: { type: 'string' },
  },
});
const [url, node] = positionals;
if (!url || !node || !v.out) throw new Error('usage: parity_dump.mjs <url> <node> --out <dir>');
const width = Number(v.width);
const mobile = width < 500;
const height = Number(v.height ?? (mobile ? 844 : 900));

/* eslint-disable */
const read = (rootSel) => {
  const root = (rootSel && [...document.querySelectorAll(rootSel)].find((e) => e.getClientRects().length)) || document.body;
  const o = rootSel ? root.getBoundingClientRect() : { x: -scrollX, y: -scrollY };
  const r1 = (n) => Math.round(n * 10) / 10;
  const hex = (c) => {
    const m = c && c.match(/[\d.]+/g); if (!m) return null;
    const a = m[3] === undefined ? 1 : +m[3]; if (a === 0) return null;
    const h = '#' + m.slice(0, 3).map((x) => Math.round(+x).toString(16).padStart(2, '0')).join('');
    return a === 1 ? h : h + '/' + Math.round(a * 100) / 100;
  };
  const box = (b) => ({ x: r1(b.x - o.x), y: r1(b.y - o.y), w: r1(b.width), h: r1(b.height) });
  const visible = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const sel = (e) => { const p = []; for (let i = 0; e && e !== document.body && i < 4; i++, e = e.parentElement) p.unshift(e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.split(' ')[0] : '')); return p.join('>'); };
  const texts = [], boxes = [], assets = [];
  const block = (e) => { while (e && getComputedStyle(e).display.startsWith('inline') && !/inline-(flex|block|grid)/.test(getComputedStyle(e).display) && e.parentElement) e = e.parentElement; return e; };
  const seen = new Map();
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let t; (t = w.nextNode()); ) {
    const e = t.parentElement; if (!t.data.trim() || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(e.tagName) || !visible(e)) continue;
    const g = document.createRange(); g.selectNodeContents(t); const b = g.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue;
    const s = getComputedStyle(e), k = block(e), key = k + '', id = `${s.fontSize}|${s.fontWeight}|${s.color}`;
    const prev = seen.get(k);
    if (prev && prev.id === id) { const x2 = Math.max(prev.R, b.right), y2 = Math.max(prev.B, b.bottom); prev.L = Math.min(prev.L, b.x); prev.T = Math.min(prev.T, b.y); prev.R = x2; prev.B = y2; prev.o.text += t.data; Object.assign(prev.o, box({ x: prev.L, y: prev.T, width: x2 - prev.L, height: y2 - prev.T })); continue; }
    const item = { text: t.data, ...box(b), size: parseFloat(s.fontSize), weight: +s.fontWeight, lh: s.lineHeight === 'normal' ? 0 : r1(parseFloat(s.lineHeight)), ls: s.letterSpacing === 'normal' ? 0 : r1(parseFloat(s.letterSpacing)), color: hex(s.color), font: s.fontFamily.split(',')[0].replace(/["']/g, ''), sel: sel(e) };
    texts.push(item); seen.set(k, { id, o: item, L: b.x, T: b.y, R: b.right, B: b.bottom });
  }
  for (const e of root.querySelectorAll('*')) {
    if (!visible(e)) continue; const b = e.getBoundingClientRect(); if (b.width < 1 || b.height < 1) continue;
    const s = getComputedStyle(e);
    if (/^(INPUT|TEXTAREA)$/.test(e.tagName) && !/checkbox|radio|file|hidden/.test(e.type)) {
      const v = e.value || e.placeholder; const ps = e.value ? s : getComputedStyle(e, '::placeholder');
      if (v) texts.push({ text: v, input: true, x: r1(b.x - o.x + parseFloat(s.paddingLeft)), y: r1(b.y - o.y), w: null, h: r1(b.height), size: parseFloat(s.fontSize), weight: +s.fontWeight, lh: r1(parseFloat(s.lineHeight) || 0), ls: 0, color: hex(ps.color), font: s.fontFamily.split(',')[0].replace(/["']/g, ''), sel: sel(e) });
    }
    if (e.tagName === 'svg' || e.tagName === 'IMG' || e.tagName === 'CANVAS' || e.tagName === 'VIDEO' || /url\(/.test(s.backgroundImage) || /url\(/.test(s.maskImage || '')) {
      assets.push({ kind: e.tagName.toLowerCase(), ...box(b), color: hex(s.color), src: (e.currentSrc || e.src || '').slice(-90) || null, viewBox: e.getAttribute('viewBox'), name: e.getAttribute('data-icon') || e.getAttribute('aria-label') || null, sel: sel(e) });
      if (e.tagName === 'svg') continue;
    }
    if (e.closest('svg')) continue;
    const bg = hex(s.backgroundColor), bw = parseFloat(s.borderTopWidth) || parseFloat(s.borderBottomWidth) || 0;
    const sh = s.boxShadow !== 'none' ? s.boxShadow.slice(0, 80) : null;
    if (bg || bw || sh || /gradient/.test(s.backgroundImage)) boxes.push({ ...box(b), fill: /gradient/.test(s.backgroundImage) ? 'gradient' : bg, stroke: bw ? hex(s.borderTopWidth !== '0px' ? s.borderTopColor : s.borderBottomColor) : null, sw: bw, r: parseFloat(s.borderTopLeftRadius) || 0, shadow: sh, pad: [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(parseFloat), gap: parseFloat(s.rowGap) || 0, tag: e.tagName.toLowerCase(), sel: sel(e) });
  }
  return { url: location.pathname + location.search, w: innerWidth, h: innerHeight, docH: document.documentElement.scrollHeight, texts, boxes, assets };
};
/* eslint-enable */

fs.mkdirSync(v.out, { recursive: true });
const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: mobile,
    deviceScaleFactor: 2,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
  });
  const page = await context.newPage();
  if (v.login) await page.goto(new URL('/api/__mock/login', url).href);
  await page.goto(url);
  await page.waitForTimeout(3000);
  for (const selector of v.click) {
    await page.locator(selector).first().click();
    await page.waitForTimeout(1500);
  }
  const base = `${v.out}/screen-${node.replace(':', '-')}`;
  const result = await page.evaluate(read, v.root ?? null);
  fs.writeFileSync(`${base}.json`, JSON.stringify(result, null, 1));
  await page.screenshot({ path: `${base}.png`, fullPage: v.click.length === 0 });
  console.log(`${base}.json · .png — 글자 ${result.texts.length} · 상자 ${result.boxes.length} · 에셋 ${result.assets.length}`);
} finally {
  await browser.close();
}
