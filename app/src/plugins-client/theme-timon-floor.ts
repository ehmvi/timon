/**
 * The Timon theme's palette for the first paint, as data — no React, no `'use client'`.
 *
 * The 2026 brand system's colours (NEW DA, `06_DESIGN_TOKENS/brand-system-v2.json`),
 * converted to the HSL triples the tokens carry:
 *
 * | Brand name       | HEX       | Dark role                      |
 * |------------------|-----------|--------------------------------|
 * | Peach champagne  | `#F9BB91` | primary (dark)                 |
 * | Warm ivory       | `#F7EFE7` | text (dark)                    |
 * | Muted warm gray  | `#BCACA4` | secondary text (dark)          |
 * | Obsidian         | `#1E1618` | text (light)                   |
 *
 * The dark surfaces are the website's night, not the kit's browns: the maintainer found
 * the kit's cacao "a touch too chocolate" next to timon-ai.com (05/11/2026),
 * so they take its hue (266°, `#16131a`), on the product's steps: with the
 * frame at 6.9% and the islands at 8.8% nothing stood apart, so the frame is
 * 4.5%, the islands 10.5%, the cards 13.5%, the menus 18.5%, the hover 22%. The light canvas leans beige, never neutral grey. In light the
 * peach cannot carry text, so the primary turns to a copper apricot.
 *
 * A COPY of the tokens of the built-in theme plugin
 * (`plugins/theme-timon/lib/client.js`, the source of truth, which reloads
 * hot). The shell's floor (`plugin-host/theme-floor.tsx`) paints it in its
 * cascade layer before hydration when Timon is the account's theme: the
 * plugin bundle is fetched after the first paint, and without the copy every
 * page would show the product palette for a moment first. The plugin's own
 * `<style>` is unlayered and wins as soon as it mounts. `theme-timon.test.ts`
 * fails when the two drift apart.
 */
export const TIMON_THEME_PLUGIN = 'theme-timon';

export const TIMON_THEME_TOKENS_CSS = `
:root {
    --font-sans: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;

    --surface-0: 266 15% 10.5%;
    --surface-1: 268 13% 13.5%;
    --surface-2: 270 12% 16%;
    --surface-3: 271 11% 18.5%;
    --surface-4: 272 10% 22%;
    --surface-sunken: 266 18% 7.5%;
    --chrome: 266 22% 4.5%;
    --surface-chip: var(--surface-3);

    --shadow-1: 0 1px 2px hsl(266 40% 2% / 0.5);
    --shadow-2: 0 6px 18px -6px hsl(266 40% 2% / 0.62), 0 2px 6px -2px hsl(266 40% 2% / 0.42);
    --shadow-3: 0 18px 44px -12px hsl(266 40% 2% / 0.78), 0 6px 14px -6px hsl(266 40% 2% / 0.5);

    --background: var(--surface-0);
    --foreground: 30 50% 93.7%;
    --card: var(--surface-1);
    --card-foreground: 30 50% 93.7%;
    --popover: var(--surface-3);
    --popover-foreground: 30 50% 93.7%;
    --primary: 24 90% 77.3%;
    --primary-foreground: 266 15% 10.5%;
    --secondary: var(--surface-4);
    --secondary-foreground: 30 50% 93.7%;
    --muted: var(--surface-2);
    --muted-foreground: 20 15% 69%;
    --accent: var(--primary);
    --accent-foreground: 266 15% 10.5%;
    --border: 268 10% 25.5%;
    --input: 271.3 9.3% 48.4%;
    --ring: var(--primary);
    --radius: 0.75rem;

    --salmon: var(--primary);
    --salmon-2: var(--primary);
    --salmon-3: var(--primary);
    --salmon-soft: var(--primary) / 0.12;

    --bubble-user: color-mix(in srgb, hsl(var(--primary)) 14%, hsl(var(--card)));
    --bubble-user-border: color-mix(in srgb, hsl(var(--primary)) 30%, hsl(var(--card)));

    --timon-scrollbar-thumb: hsl(var(--primary) / 0.26);
    --timon-scrollbar-thumb-hover: hsl(var(--primary) / 0.45);

    --hl-bg: #110e15;

    --primary-text: 24 90% 77.3%;
    --primary-glow: 29.6 85.9% 80.6%;
    --foreground-2: 315 9.3% 83.1%;
    --faint-foreground: 281.5 6.8% 62.5%;

    --destructive: 6.1 85.6% 72.7%;
    --success: 141.9 69.2% 58%;
    --warning: 43.9 87.3% 69%;

    --state-working: 24.4 83.3% 64.7%;
    --state-waiting: var(--warning);
    --state-blocked: var(--destructive);
    --state-done: var(--success);
    --state-idle: var(--muted-foreground);

    --tag-teal: 191.5 26.5% 19.2%;
    --tag-teal-ink: 174.5 61.9% 45.3%;
    --tag-azure: 223.1 33.3% 22.9%;
    --tag-azure-ink: 215.4 97.4% 70%;
    --tag-indigo: 244 23.8% 24.7%;
    --tag-indigo-ink: 237.1 100% 79.4%;
    --tag-violet: 263.2 25.6% 23.7%;
    --tag-violet-ink: 261.2 86.4% 76.9%;
    --tag-orchid: 288.9 23.5% 22.5%;
    --tag-orchid-ink: 297.3 58.2% 70%;
    --tag-sand: 352.5 7.1% 22%;
    --tag-sand-ink: 34.7 29.5% 62.2%;
    --tag-rose: 319.2 22.1% 22.2%;
    --tag-rose-ink: 334.5 70.6% 72%;
    --tag-slate: 245.5 9.7% 22.2%;
    --tag-slate-ink: 217.8 15.8% 66.5%;

    --kind-code: var(--tag-azure);
    --kind-code-ink: var(--tag-azure-ink);
    --kind-review: var(--tag-violet);
    --kind-review-ink: var(--tag-violet-ink);
    --kind-merge: var(--tag-teal);
    --kind-merge-ink: var(--tag-teal-ink);
    --kind-research: var(--tag-orchid);
    --kind-research-ink: var(--tag-orchid-ink);
    --kind-doc: var(--tag-rose);
    --kind-doc-ink: var(--tag-rose-ink);
    --kind-chore: var(--tag-sand);
    --kind-chore-ink: var(--tag-sand-ink);

    --radius-island: 20px;
    --timon-island-radius: var(--radius-island);
    --radius-control: 999px;
    --radius-chip: 999px;
    --radius-card: 14px;

    --text-display: 700 36px/1.1667 var(--font-sans);
    --text-h1: 700 26px/1.2308 var(--font-sans);
    --text-h2: 650 18px/1.3333 var(--font-sans);
    --text-title: 600 15px/1.4667 var(--font-sans);
    --text-body: 400 14px/1.5 var(--font-sans);
    --text-ui: 500 13px/1.3846 var(--font-sans);
    --text-small: 450 12px/1.4167 var(--font-sans);
    --text-micro: 500 11px/1.3636 var(--font-sans);
    --text-figure: 700 30px/1.1333 var(--font-sans);
    --emphasis-weight: 700;

    --glow-warm: 24.4 83.3% 64.7%;
    --well: color-mix(in srgb, hsl(var(--foreground)) 7%, transparent);
    --selection-mark-height: 2px;
    --selection-mark-inset: 12px;
    --indicator-fill: linear-gradient(90deg, transparent 0%, color-mix(in srgb, hsl(var(--primary)) 65%, transparent) 22%, hsl(var(--primary-glow, var(--primary))) 50%, color-mix(in srgb, hsl(var(--primary)) 65%, transparent) 78%, transparent 100%);
    --indicator-glow: drop-shadow(0 0 6px hsl(var(--primary) / 0.85)) drop-shadow(0 0 14px hsl(var(--glow-warm, var(--primary)) / 0.45));
    --quota-ring-size: 28px;
    --quota-ring-size-compact: 24px;
    --quota-ring-gap: 4px;
    --quota-ring-track: color-mix(in srgb, hsl(var(--foreground)) 14%, transparent);
}

:root.light {
    --surface-0: 33 32% 93.2%;
    --surface-1: 35 38% 97.6%;
    --surface-2: 33 30% 91.4%;
    --surface-3: 35 40% 98.8%;
    --surface-4: 32 30% 88.4%;
    --surface-sunken: 33 30% 91.4%;
    --chrome: 32 24% 87.8%;
    --surface-chip: var(--surface-2);

    --shadow-1: 0 1px 2px hsl(15 30% 20% / 0.08);
    --shadow-2: 0 6px 18px -6px hsl(15 30% 20% / 0.14), 0 2px 6px -2px hsl(15 30% 20% / 0.08);
    --shadow-3: 0 18px 44px -12px hsl(15 30% 20% / 0.2), 0 6px 14px -6px hsl(15 30% 20% / 0.12);

    --background: var(--surface-0);
    --foreground: 345 12% 13%;
    --card: var(--surface-1);
    --card-foreground: 345 12% 13%;
    --popover: var(--surface-3);
    --popover-foreground: 345 12% 13%;
    --primary: 21.1 51.8% 43.1%;
    --primary-foreground: 30 33.3% 98.8%;
    --secondary: var(--surface-4);
    --secondary-foreground: 345 12% 13%;
    --muted: var(--surface-2);
    --muted-foreground: 18 10% 30%;
    --accent: var(--primary);
    --accent-foreground: 30 60% 97.5%;
    --border: 30 24% 81.5%;
    --input: 27.4 13.7% 50%;
    --ring: var(--primary);

    --salmon: var(--primary);
    --salmon-2: var(--primary);
    --salmon-3: var(--primary);
    --salmon-soft: var(--primary) / 0.12;

    --bubble-user: color-mix(in srgb, hsl(var(--primary)) 3%, hsl(var(--surface-2)));
    --bubble-user-border: color-mix(in srgb, hsl(var(--primary)) 14%, hsl(var(--surface-2)));

    --timon-scrollbar-thumb: hsl(var(--primary) / 0.28);
    --timon-scrollbar-thumb-hover: hsl(var(--primary) / 0.48);

    --hl-bg: #efe7de;
    /* The default code colours are tuned for white: on this warmer block the
     * comments, functions, strings and keywords fell to 3.7-4.4:1. One step
     * deeper (GitHub's own darker shades) brings each above 5:1. */
    --hl-comment: #57606a;
    --hl-keyword: #a40e26;
    --hl-string: #0f6b2e;
    --hl-function: #6639ba;

    --primary-text: 20 68.2% 34.5%;
    --primary-glow: 20.8 61.9% 48.4%;
    --foreground-2: 310.9 8.4% 25.7%;
    --faint-foreground: 315 6.3% 37.6%;

    --destructive: 3.2 71.3% 41%;
    --success: 144.3 63.1% 27.6%;
    --warning: 41.3 100% 23.9%;

    --state-working: 17.8 68.5% 38.6%;

    --tag-teal: 169.4 34.7% 90.4%;
    --tag-teal-ink: 174 38% 31%;
    --tag-azure: 215 63.2% 92.5%;
    --tag-azure-ink: 215.8 60.9% 43.1%;
    --tag-indigo: 243.8 53.3% 94.1%;
    --tag-indigo-ink: 236.9 61.4% 56.3%;
    --tag-violet: 271.8 51.5% 93.5%;
    --tag-violet-ink: 261.3 52.7% 52.7%;
    --tag-orchid: 307.5 44.4% 92.9%;
    --tag-orchid-ink: 296.2 36.4% 42.5%;
    --tag-sand: 35 30% 92.2%;
    --tag-sand-ink: 36 18.5% 37.1%;
    --tag-rose: 341.1 57.6% 93.5%;
    --tag-rose-ink: 334.9 43.7% 43.9%;
    --tag-slate: 240 2.6% 92.4%;
    --tag-slate-ink: 217.1 10.3% 39.8%;

    --glow-warm: 17.8 68.5% 38.6%;
    --indicator-glow: drop-shadow(0 0 4px hsl(var(--primary) / 0.55));
}
`;

