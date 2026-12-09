/**
 * Every shipped backend profile has a logo.
 *
 * `backend.brand` is a key into `BRAND_ICONS`; a key with no path degrades to
 * a letter pill, silently — that is how `opencode` and `nous` shipped without
 * a logo in the Quota widget and the backends settings. The product's profiles
 * live in its official provider plugins (`orchestrator/official-providers/<pkg>/lib`),
 * one `export const <NAME>_PROFILE = { … }` each, and are read with the TypeScript
 * parser (the two packages stay independent at runtime, but a test may read the
 * repository): no regex on the source, so the guard depends on neither indentation
 * nor field order.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { BRAND_KEYS, BrandMark, isPicture, isSingleColourSvg } from '../components/brand-mark';
import { TIMON_LOCKUP, TIMON_MARK, TIMON_WORDMARK } from './brand-mark';

// BrandMark predates the automatic JSX runtime and expects `React` in scope.
Object.defineProperty(globalThis, 'React', { value: React, configurable: true, writable: true });

const OFFICIAL_PROVIDERS = fileURLToPath(new URL('../../../orchestrator/official-providers', import.meta.url));

interface ProfileEntry {
  id: string;
  brand: string | null;
}

/** String value of the property `name` of an object literal, or null. */
function stringProp(obj: ts.ObjectLiteralExpression, name: string): string | null {
  for (const prop of obj.properties) {
    if (!ts.isPropertyAssignment(prop)) continue;
    const key = ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name) ? prop.name.text : null;
    if (key !== name) continue;
    return ts.isStringLiteralLike(prop.initializer) ? prop.initializer.text : null;
  }
  return null;
}

/** One entry per top-level `const <NAME>_PROFILE = { … }` of a module. A profile
 *  without `brand` is reported with `brand: null`, never skipped. */
function parseProfiles(src: string): ProfileEntry[] {
  const file = ts.createSourceFile('profile.js', src, ts.ScriptTarget.Latest, true);
  const entries: ProfileEntry[] = [];
  file.forEachChild((node) => {
    if (!ts.isVariableStatement(node)) return;
    for (const decl of node.declarationList.declarations) {
      if (!ts.isIdentifier(decl.name) || !decl.name.text.endsWith('_PROFILE') || !decl.initializer) continue;
      // Unwrap `{…} as X` / `{…} satisfies X`.
      let init: ts.Expression = decl.initializer;
      while (ts.isAsExpression(init) || ts.isSatisfiesExpression(init) || ts.isParenthesizedExpression(init)) {
        init = init.expression;
      }
      assert.ok(ts.isObjectLiteralExpression(init), `${decl.name.text} is not an object literal`);
      entries.push({ id: stringProp(init, 'id') ?? '?', brand: stringProp(init, 'brand') });
    }
  });
  return entries;
}

/** Every profile the official provider plugins ship. Throws when none is found, so a moved table cannot pass silently. */
function shippedProfiles(): ProfileEntry[] {
  const entries = readdirSync(OFFICIAL_PROVIDERS).flatMap((pkg) => {
    const lib = join(OFFICIAL_PROVIDERS, pkg, 'lib');
    let names: string[];
    try { names = readdirSync(lib); } catch { return []; }
    return names.filter((name) => name.endsWith('.js')).flatMap((name) => parseProfiles(readFileSync(join(lib, name), 'utf8')));
  });
  assert.ok(entries.length > 0, 'no `*_PROFILE` found under orchestrator/official-providers');
  return entries;
}

/** Profiles whose brand is missing or has no logo. */
function withoutLogo(entries: ProfileEntry[]): string[] {
  return entries.filter((e) => !e.brand || !BRAND_KEYS.includes(e.brand)).map((e) => e.id);
}

const shipped = shippedProfiles();

test('every shipped profile is parsed, with an id', () => {
  assert.ok(shipped.every((e) => e.id !== '?'));
});

test('every shipped profile declares a brand that resolves to a logo', () => {
  assert.deepEqual(withoutLogo(shipped), [], 'profiles without a resolved logo');
});

test('a profile without a brand, or with an unknown one, fails the guard', () => {
  const bad = parseProfiles(
    "export const A_PROFILE = { id: 'a' }; export const B_PROFILE = { id: 'b', brand: 'nope' }; export const C_PROFILE = { id: 'c', brand: 'nous' };",
  );
  assert.deepEqual(withoutLogo(bad), ['a', 'b']);
});

test('tab indentation and another field order are read correctly', () => {
  const odd = parseProfiles(
    "export const A_PROFILE = {\n\t\tlabel: 'A',\n\t\tbrand: 'nous',\n\t\tid: 'a',\n\t};\nexport const B_PROFILE = { brand: 'nope', 'id': 'b' };\nexport const C_PROFILE = {\n\t\t\tid: 'c',\n\t};\n",
  );
  assert.deepEqual(odd, [
    { id: 'a', brand: 'nous' },
    { id: 'b', brand: 'nope' },
    { id: 'c', brand: null },
  ]);
  assert.deepEqual(withoutLogo(odd), ['b', 'c']);
});

test('a module without a profile yields none, and a profile that is not a literal fails loudly', () => {
  assert.deepEqual(parseProfiles('export const OTHER = {};'), []);
  assert.throws(() => parseProfiles('export const X_PROFILE = make();'), /not an object literal/);
});

test('the profiles of every official provider are read', () => {
  const ids = shipped.map(({ id }) => id);
  for (const id of ['grok', 'copilot', 'opencode', 'hermes', 'pi']) assert.ok(ids.includes(id), id);
});

test('a shipped brand renders an svg, not the letter pill', () => {
  for (const { id, brand } of shipped) {
    const html = renderToStaticMarkup(React.createElement(BrandMark, { brand: brand ?? '', className: 'size-4' }));
    assert.match(html, /^<svg/, `${id} fell back to the letter pill`);
  }
});

test('a logo a provider declared is drawn as an image; nothing that would be fetched is', () => {
  const svg = 'data:image/svg+xml;base64,PHN2Zy8+';
  assert.equal(isPicture(svg), true);
  assert.equal(isPicture('/api/uploads/backends/abc.png'), true);
  for (const refused of ['https://evil.example/logo.png', 'data:text/html;base64,PHNjcmlwdD4=', 'data:image/svg+xml,<svg/>', 'javascript:alert(1)', '🦊']) {
    assert.equal(isPicture(refused), false, refused);
  }
  const html = renderToStaticMarkup(React.createElement(BrandMark, { icon: svg, className: 'size-4' }));
  assert.match(html, /<img[^>]+src="data:image\/svg\+xml;base64,PHN2Zy8\+"/);
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(BrandMark, { icon: 'https://evil.example/logo.png' })), /<img/);
});

const svgUrl = (markup: string): string => `data:image/svg+xml;base64,${Buffer.from(markup).toString('base64')}`;

test('a currentColor logo is painted as a mask in the text colour, never injected as markup', () => {
  const mono = svgUrl('<svg viewBox="0 0 16 16"><path fill="currentColor" d="M0 0h16v16z"/><path style="stroke: currentColor; fill: none" d="M0 0"/></svg>');
  assert.equal(isSingleColourSvg(mono), true);
  const html = renderToStaticMarkup(React.createElement(BrandMark, { icon: mono, className: 'size-4' }));
  assert.match(html, /^<span aria-hidden="true" class="[^"]*bg-current[^"]*size-4"/);
  assert.match(html, /mask-image:url\(&quot;data:image\/svg\+xml;base64,/);
  assert.doesNotMatch(html, /<img|<svg|<path/);
});

test('a multi-colour logo, a logo without currentColor, an upload and an emoji keep their own colours', () => {
  const coloured = [
    svgUrl('<svg><path fill="currentColor"/><path fill="#ff7000"/></svg>'),
    svgUrl('<svg><path style="fill:currentColor"/><stop stop-color="red"/></svg>'),
    svgUrl('<svg><path fill="url(#g)"/><path fill="currentColor"/></svg>'),
    svgUrl('<svg><path d="M0 0"/></svg>'),
    svgUrl('<svg><path fill="#000"/></svg>'),
  ];
  for (const icon of coloured) {
    assert.equal(isSingleColourSvg(icon), false, icon);
    assert.match(renderToStaticMarkup(React.createElement(BrandMark, { icon })), /^<img/);
  }
  const upload = '/api/uploads/backends/abc.png';
  assert.equal(isSingleColourSvg(upload), false);
  // React 19 hoists a preload link in front of an image with a real URL; it is not part of the mark.
  const withoutPreload = (html: string) => html.replace(/<link [^>]*\/>/g, '');
  assert.equal(
    withoutPreload(renderToStaticMarkup(React.createElement(BrandMark, { icon: upload, className: 'size-4' }))),
    '<img src="/api/uploads/backends/abc.png" alt="" class="shrink-0 rounded-md object-cover size-4"/>',
  );
  assert.equal(
    renderToStaticMarkup(React.createElement(BrandMark, { icon: '🦊', className: 'size-4' })),
    '<span class="grid place-items-center leading-none size-4" aria-hidden="true">🦊</span>',
  );
});

test('a data URL that is not clean base64 is never put in a style', () => {
  const clean = svgUrl('<svg fill="currentColor"/>');
  assert.equal(isSingleColourSvg(clean), true);
  assert.equal(isSingleColourSvg(`${clean}");background:url(https://evil.example/x`), false);
});

/** Bounding box of a path made of M/L/H/V/C/Z, absolute or relative; each cubic is sampled. */
function pathBox(d: string): { minX: number; minY: number; maxX: number; maxY: number } {
  const arity: Record<string, number> = { m: 2, l: 2, h: 1, v: 1, c: 6, z: 0 };
  const xs: number[] = [];
  const ys: number[] = [];
  let x = 0, y = 0, sx = 0, sy = 0;
  for (const [, letter = '', args = ''] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const nums = (args.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    let cmd = letter;
    const lower = cmd.toLowerCase();
    const n = arity[lower];
    assert.ok(n !== undefined, `unexpected command ${cmd}`);
    if (n === 0) { x = sx; y = sy; continue; }
    assert.equal(nums.length % n, 0, `${cmd} takes ${n} numbers at a time`);
    for (let i = 0; i < nums.length; i += n) {
      const rel = cmd === cmd.toLowerCase();
      const op = cmd.toLowerCase();
      const at = (k: number) => nums[i + k] ?? Number.NaN;
      const ax = (k: number) => (rel ? x : 0) + at(k);
      const ay = (k: number) => (rel ? y : 0) + at(k);
      if (op === 'c') {
        const px = [x, ax(0), ax(2), ax(4)] as const;
        const py = [y, ay(1), ay(3), ay(5)] as const;
        for (let s = 0; s <= 200; s++) {
          const u = s / 200, v = 1 - u;
          const w = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u] as const;
          xs.push(w[0] * px[0] + w[1] * px[1] + w[2] * px[2] + w[3] * px[3]);
          ys.push(w[0] * py[0] + w[1] * py[1] + w[2] * py[2] + w[3] * py[3]);
        }
        x = px[3]; y = py[3];
        continue;
      }
      if (op === 'h') x = ax(0);
      else if (op === 'v') y = ay(0);
      else { const nx = ax(0); y = ay(1); x = nx; }
      if (op === 'm') { sx = x; sy = y; cmd = rel ? 'l' : 'L'; }
      xs.push(x); ys.push(y);
    }
  }
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}

/** Every path inside a `viewBox` that starts at `0 0`; returns their boxes. */
function assertInside(paths: readonly string[], viewBox: string, label: string) {
  const [ox = Number.NaN, oy = Number.NaN, w = Number.NaN, h = Number.NaN] = viewBox.split(' ').map(Number);
  assert.deepEqual([ox, oy], [0, 0], `${label}: the viewBox starts at 0 0`);
  return paths.map((d) => {
    assert.ok(d.startsWith('M') && !d.includes('NaN'), label);
    const box = pathBox(d);
    assert.ok(box.minX >= 0 && box.minY >= 0, `${label} leaves its box at the top or left: ${JSON.stringify(box)}`);
    assert.ok(box.maxX <= w + 1e-9 && box.maxY <= h + 1e-9, `${label} leaves its box at the bottom or right: ${JSON.stringify(box)}`);
    return box;
  });
}

test('the Timon mark is the official T, drawn from 0 0 and inside its box', () => {
  assert.equal(TIMON_MARK.viewBox, '0 0 214.2 137');
  assert.equal(TIMON_MARK.ratio, 214.2 / 137);
  const [box = { minX: 1, minY: 1, maxX: 0, maxY: 0 }] = assertInside([TIMON_MARK.d], TIMON_MARK.viewBox, 'mark');
  // The shift is baked in: the T touches its box (to a tenth of a unit), it does not float in it.
  assert.ok(box.minX < 0.1 && box.minY < 0.1 && box.maxX > 214.1 && box.maxY > 136.9, JSON.stringify(box));
});

test('the wordmark is the official TIMON, five shapes drawn from 0 0 and inside their box', () => {
  assert.equal(TIMON_WORDMARK.viewBox, '0 0 558.3 94');
  assert.equal(TIMON_WORDMARK.ratio, 558.3 / 94);
  assert.equal(TIMON_WORDMARK.paths.length, 5);
  const boxes = assertInside(TIMON_WORDMARK.paths, TIMON_WORDMARK.viewBox, 'wordmark');
  assert.ok(Math.min(...boxes.map((b) => b.minX)) < 0.1, 'starts at the left edge');
  assert.ok(Math.max(...boxes.map((b) => b.maxX)) > 558.2, 'ends at the right edge');
  assert.deepEqual({ ...TIMON_LOCKUP }, { gap: 10.6, top: 28.3 });
  assert.ok(TIMON_LOCKUP.top + 94 <= 137, 'the word stays within the height of the T');
});
