/**
 * The Timon theme, a built-in plugin package (`plugins/theme-timon`): the
 * default theme of an account without a row, worn only by the account that
 * has it as its theme, the 2026 palette in dark and light, and a floor copy
 * of its tokens that must stay equal to the package's.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DEFAULT_CHROME_PREFS, isClientPluginWanted, type PublicPlugin } from './plugin-host/loader';
import { ThemeFloor } from './plugin-host/theme-floor';
import { DEFAULT_USER_PREFS } from './auth';
import { TIMON_THEME_PLUGIN, TIMON_THEME_TOKENS_CSS } from '@/plugins-client/theme-timon-floor';

Object.defineProperty(globalThis, 'React', { value: React, configurable: true, writable: true });

/** The floor takes an optional props object: typed here so `createElement` keeps the `theme` prop. */
const Floor = ThemeFloor as (props: { theme?: string }) => React.ReactElement;

const repo = resolve(process.cwd(), '..');
const pkgDir = join(repo, 'plugins', 'theme-timon');
const clientSource = readFileSync(join(pkgDir, 'lib', 'client.js'), 'utf8');
const template = (name: string) => new RegExp(`const ${name} = \`([\\s\\S]*?)\``).exec(clientSource)?.[1] ?? '';

/** A token's value in one block (`:root` or `:root.light`), as written. */
const token = (block: string, name: string) => new RegExp(`\\n    --${name}: ([^;]+);`).exec(block)?.[1] ?? '';
/** An HSL triple ("H S% L%") to sRGB channels in 0..1. */
const rgb = (triple: string) => {
  const [h = 0, s = 0, l = 0] = triple.split(/\s+/).map((part) => Number.parseFloat(part));
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const k = (n: number) => (n + h / 30) % 12;
  return [0, 8, 4].map((n) => l / 100 - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)));
};
const hex = (triple: string) => `#${rgb(triple).map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
/** The WCAG 2 contrast ratio of two HSL triples. */
const contrast = (a: string, b: string) => {
  const luminance = (triple: string) => rgb(triple)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i]!, 0);
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

test('the Timon theme is the default an account without a row gets', () => {
  assert.equal(DEFAULT_USER_PREFS.theme, TIMON_THEME_PLUGIN);
  assert.equal(DEFAULT_CHROME_PREFS.theme, TIMON_THEME_PLUGIN);
});

test('a built-in package: listed, a theme manifest, named Timon', () => {
  const list = JSON.parse(readFileSync(join(repo, 'orchestrator', 'builtin-plugins.json'), 'utf8')) as { plugins: { pkg: string; source: string; enabledByDefault?: boolean }[] };
  const entry = list.plugins.find((p) => p.source === '../plugins/theme-timon');
  assert.ok(entry && entry.enabledByDefault !== false, 'shipped and on');
  const manifest = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8')) as { name: string; timon: { id: string; kind: string; label: string; client: { slots: string[] } } };
  assert.equal(manifest.name, entry.pkg);
  assert.equal(manifest.timon.id, TIMON_THEME_PLUGIN);
  assert.equal(manifest.timon.kind, 'theme');
  assert.equal(manifest.timon.label, 'Timon');
  assert.deepEqual(manifest.timon.client.slots, ['theme']);
});

test('installed is not worn: the loader mounts it only for the account that chose it', () => {
  const plugin = { id: TIMON_THEME_PLUGIN, state: 'active', kind: ['theme'], client: { rev: '1', slots: ['theme'] } } as unknown as PublicPlugin;
  assert.equal(isClientPluginWanted(plugin, { theme: TIMON_THEME_PLUGIN, layout: '@timon/ui-layout' }), true);
  assert.equal(isClientPluginWanted(plugin, { theme: '@timon/ui-theme', layout: '@timon/ui-layout' }), false);
});

test('the package registers its palette and its glows in the theme slot', async (t) => {
  const platform = clientSource.replace(/import React from 'react'\n/, 'const React = globalThis.__timonThemeReact\n');
  assert.notEqual(platform, clientSource, 'the client imports react');
  Object.assign(globalThis, { __timonThemeReact: React });
  const dir = mkdtempSync(join(tmpdir(), 'theme-timon-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, 'client.mjs'), platform);
  const mod = await import(pathToFileURL(join(dir, 'client.mjs')).href) as { apply: (ctx: unknown) => unknown };
  let slot = '';
  let Component: React.ComponentType | null = null;
  mod.apply({ slots: { register: (options: { slot: string }, C: React.ComponentType) => { slot = options.slot; Component = C; return () => undefined; } } });
  assert.equal(slot, 'theme');
  const html = renderToStaticMarkup(React.createElement(Component!));
  assert.ok(html.includes('id="timon-theme-timon"') && html.includes('--surface-0: 266 15% 10.5%') && html.includes('radial-gradient'));
});

test('the floor copy is the package\'s tokens, word for word', () => {
  const tokens = template('TOKENS');
  assert.ok(tokens.includes('--primary'), 'TOKENS read from the package');
  assert.equal(TIMON_THEME_TOKENS_CSS, tokens, 'app/src/plugins-client/theme-timon-floor.ts must copy plugins/theme-timon/lib/client.js');
});

test('the palette: the website\'s violet-black in dark, beige in light, peach and copper', () => {
  const [dark, light] = template('TOKENS').split(':root.light');
  assert.ok(dark && light);
  assert.match(dark, /--surface-0: 266 15% 10\.5%;/);
  // The frame, the islands and the cards read apart: steps of at least 2.5 points, the frame well below.
  const lightness = (name: string) => Number(new RegExp(`--${name}: [\\d.]+ [\\d.]+% ([\\d.]+)%`).exec(dark)?.[1]);
  assert.ok(lightness('surface-0') - lightness('chrome') >= 5, 'islands stand off the frame');
  assert.ok(lightness('surface-1') - lightness('surface-0') >= 2.5, 'cards stand off the islands');
  assert.ok(lightness('border') > lightness('surface-4'), 'borders above the highest surface');
  assert.match(dark, /--primary: 24 90% 77\.3%;/);
  assert.match(dark, /--foreground: 30 50% 93\.7%;/);
  assert.match(light, /--surface-0: 33 32% 93\.2%;/);
  // The charter's copper (v1.5.0), deep enough to carry its light text at 4.5:1.
  assert.match(light, /--primary: 21\.1 51\.8% 43\.1%;/);
  assert.equal(hex(token(light, 'primary')), '#A75D35');
  assert.equal(hex(token(light, 'primary-foreground')), '#FDFCFB');
  const surfaces = (block: string) => [...block.matchAll(/--surface-\d: ([\d.]+) ([\d.]+)%/g)].map((m) => ({ h: Number(m[1]), s: Number(m[2]) }));
  assert.ok(surfaces(dark).length >= 5 && surfaces(light).length >= 5);
  for (const { h, s } of surfaces(dark)) assert.ok(h >= 260 && h <= 280 && s >= 10, `violet-black like the site: ${h} ${s}%`);
  for (const { h, s } of surfaces(light)) assert.ok(h >= 25 && h <= 40 && s >= 30, `beige, not neutral: ${h} ${s}%`);
});

test('the glows stay light, follow the system\'s reduced effects, and never reach the floor', () => {
  const glow = template('GLOW');
  // Charter v1.6.0: the calm backdrop's horizon is 18% of `--glow-warm` in
  // dark and of apricot in light; no light behind the whole page goes past
  // that, now that it also paints the main page canvases. The scene lights are
  // scoped to one surface and run brighter.
  const ambient = [...glow.matchAll(/\n {4}--(?:backdrop-calm|indicator-wash): ([^;]+);/g)].map((m) => m[1]!).join(' ');
  const alphas = [...ambient.matchAll(/(?:\/ |, )(0\.\d+)\)/g)].map((m) => Number(m[1]));
  assert.ok(alphas.length >= 4);
  for (const a of alphas) assert.ok(a <= 0.18, `glow ${a}`);
  assert.match(glow, /body \{\s*background-image: var\(--backdrop-calm\);/);
  assert.match(glow, /@media \(prefers-reduced-transparency: reduce\) \{[\s\S]*--backdrop-calm: none;/);
  // Still lights, not motion: reduced motion keeps them (globals.css stops the
  // animations), only reduced transparency takes them away.
  assert.doesNotMatch(glow, /prefers-reduced-motion/);
  assert.ok(!TIMON_THEME_TOKENS_CSS.includes('radial-gradient'));
});

test('charter v1.6.0: the scene, decision and card tokens, scoped and turned off with reduced effects', () => {
  const glow = template('GLOW');
  const [ambient, reduced] = glow.split('@media');
  const [glowDark, glowLight] = (ambient ?? '').split(':root.light');
  assert.ok(glowDark && glowLight && reduced);
  for (const block of [glowDark, glowLight]) {
    for (const name of ['backdrop-scene', 'island-lit', 'state-panel-glow', 'mascot-shadow', 'kanban-column-live', 'composer-horizon']) {
      assert.match(token(block, name), /^radial-gradient\(/, `--${name}`);
    }
    assert.match(token(block, 'island-lit'), /hsl\(var\(--state-waiting, var\(--warning\)\) \/ 0\.1\d\)/);
    assert.match(token(block, 'kanban-column-live'), /hsl\(var\(--state-working, var\(--primary\)\) \/ 0\.1\d\)/);
  }
  // Scoped lights: the page itself only wears the calm backdrop.
  assert.doesNotMatch(glow, /body \{[^}]*--(?:backdrop-scene|island-lit|state-panel-glow|kanban-column-live|composer-horizon)/);
  assert.match(reduced, /^ \(prefers-reduced-transparency: reduce\) \{/);
  const off = reduced.replace(/\n {8}/g, '\n    ');
  assert.equal(token(off, 'backdrop-scene'), 'hsl(var(--surface-0))');
  for (const name of ['island-lit', 'state-panel-glow', 'kanban-column-live', 'composer-horizon']) assert.equal(token(off, name), 'none', `--${name} under reduced effects`);
  const [dark] = template('TOKENS').split(':root.light');
  assert.equal(token(dark!, 'radius-card'), '14px');
  assert.ok(TIMON_THEME_TOKENS_CSS.includes('--radius-card: 14px;'), 'the floor carries the card radius too');
});

test('charter v1.6.0: the horizon selection mark and its companions, in dark and light', () => {
  const [dark, light] = template('TOKENS').split(':root.light');
  assert.ok(dark && light);
  assert.equal(token(dark, 'glow-warm'), '24.4 83.3% 64.7%');
  assert.equal(token(light, 'glow-warm'), '17.8 68.5% 38.6%');
  assert.equal(token(dark, 'selection-mark-height'), '2px');
  assert.match(token(dark, 'well'), /^color-mix\(in srgb, hsl\(var\(--foreground\)\) 7%, transparent\)$/);
  assert.match(token(dark, 'indicator-fill'), /^linear-gradient\(90deg, /);
  for (const block of [dark, light]) assert.match(token(block, 'indicator-glow'), /^drop-shadow\(/);
  for (const name of ['size', 'size-compact', 'gap', 'track']) assert.ok(token(dark, `quota-ring-${name}`), `--quota-ring-${name}`);
});

test('the floor paints Timon\'s tokens before hydration for an account that wears it, after the product\'s', () => {
  const worn = renderToStaticMarkup(React.createElement(Floor, { theme: TIMON_THEME_PLUGIN }));
  assert.ok(worn.includes('@layer timon-floor'));
  assert.ok(worn.lastIndexOf('--surface-0: 266 15% 10.5%') > worn.indexOf('--surface-0: 220 12% 11%'), 'after the product\'s, so it wins in the layer');
  const product = renderToStaticMarkup(React.createElement(Floor, { theme: '@timon/ui-theme' }));
  assert.ok(!product.includes('266 15% 10.5%'), 'an account on the product theme gets the product floor only');
});

test('charter v1.5.0: text primary, state, tag and kind families, in dark and light', () => {
  const [dark, light] = template('TOKENS').split(':root.light');
  assert.ok(dark && light);
  assert.equal(hex(token(dark, 'primary-text')), '#F9BB91');
  assert.equal(hex(token(light, 'primary-text')), '#94441C');
  for (const s of ['surface-0', 'surface-1', 'surface-2', 'surface-3']) {
    const ratio = contrast(token(light, 'primary-text'), token(light, s));
    assert.ok(ratio >= 5.2, `--primary-text on --${s} (light): ${ratio.toFixed(2)}:1`);
  }
  assert.ok(contrast(token(light, 'primary'), token(light, 'primary-foreground')) >= 4.5, 'light primary button text');
  for (const name of ['primary-glow', 'foreground-2', 'faint-foreground', 'destructive', 'success', 'warning', 'state-working']) {
    assert.match(token(dark, name), /^[\d.]+ [\d.]+% [\d.]+%$/, `--${name} (dark)`);
    assert.match(token(light, name), /^[\d.]+ [\d.]+% [\d.]+%$/, `--${name} (light)`);
  }
  for (const state of ['waiting', 'blocked', 'done', 'idle']) assert.match(token(dark, `state-${state}`), /^var\(--[\w-]+\)$/, `--state-${state}`);
  for (const tag of ['teal', 'azure', 'indigo', 'violet', 'orchid', 'sand', 'rose', 'slate']) {
    for (const block of [dark, light]) {
      assert.ok(token(block, `tag-${tag}`), `--tag-${tag}`);
      assert.ok(token(block, `tag-${tag}-ink`), `--tag-${tag}-ink`);
    }
  }
  for (const kind of ['code', 'review', 'merge', 'research', 'doc', 'chore']) {
    assert.match(token(dark, `kind-${kind}`), /^var\(--tag-[a-z]+\)$/, `--kind-${kind}`);
    assert.match(token(dark, `kind-${kind}-ink`), /^var\(--tag-[a-z]+-ink\)$/, `--kind-${kind}-ink`);
  }
});

test('the islands round at 20px under Timon', () => {
  const [dark] = template('TOKENS').split(':root.light');
  assert.equal(token(dark!, 'radius-island'), '20px');
  assert.equal(token(dark!, 'timon-island-radius'), 'var(--radius-island)');
});

test('charter v1.5.0: the type scale, the emphasis weight and the pill radius', () => {
  const [dark] = template('TOKENS').split(':root.light');
  assert.ok(dark);
  const scale = {
    display: '700 36px/1.1667', h1: '700 26px/1.2308', h2: '650 18px/1.3333', title: '600 15px/1.4667', body: '400 14px/1.5',
    ui: '500 13px/1.3846', small: '450 12px/1.4167', micro: '500 11px/1.3636', figure: '700 30px/1.1333',
  };
  for (const [step, font] of Object.entries(scale)) assert.equal(token(dark, `text-${step}`), `${font} var(--font-sans)`, `--text-${step}`);
  assert.equal(token(dark, 'emphasis-weight'), '700');
  assert.equal(token(dark, 'radius-control'), '999px');
  assert.equal(token(dark, 'radius-chip'), '999px');
  assert.match(token(dark, 'font-sans'), /^Inter, /, 'the app\'s Inter stack, already served');
  assert.ok(TIMON_THEME_TOKENS_CSS.includes('--text-figure: 700 30px/1.1333 var(--font-sans);'), 'the floor carries the scale too');
});

test('the merge keeps the app\'s own keys', () => {
  const [dark, light] = template('TOKENS').split(':root.light');
  assert.ok(dark && light);
  assert.equal(token(dark, 'radius'), '0.75rem');
  for (const block of [dark, light]) {
    assert.equal(token(block, 'salmon'), 'var(--primary)');
    assert.match(token(block, 'bubble-user'), /^color-mix\(/);
    assert.match(token(block, 'timon-scrollbar-thumb'), /^hsl\(var\(--primary\) \/ 0\.\d+\)$/);
    assert.match(token(block, 'surface-chip'), /^var\(--surface-\d\)$/);
    assert.match(token(block, 'hl-bg'), /^#[0-9a-f]{6}$/);
  }
  assert.ok(template('GLOW').includes('radial-gradient'));
});

test('a field\'s outline holds 3:1 on every surface it sits on, dark and light', () => {
  const [dark, light] = template('TOKENS').split(':root.light');
  assert.ok(dark && light);
  for (const [theme, block] of [['dark', dark], ['light', light]] as const) {
    for (const s of ['surface-0', 'surface-1', 'surface-2', 'surface-3']) {
      const ratio = contrast(token(block, 'input'), token(block, s));
      assert.ok(ratio >= 3, `--input on --${s} (${theme}): ${ratio.toFixed(2)}:1`);
    }
  }
});
