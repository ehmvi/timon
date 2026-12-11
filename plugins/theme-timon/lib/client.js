import React from 'react'

/**
 * The Timon theme: the brand palette, dark and light.
 *
 * A built-in plugin (`orchestrator/builtin-plugins.json`), written like any
 * third-party theme (`docs/PLUGINS.md`, its section on themes): it registers in
 * the `theme` slot, and the loader only mounts it for an account that chose
 * it — the default of every account made from 0.1.7 on. Being a package, it
 * reloads hot: editing this file takes effect without rebuilding the app.
 *
 * Dark: the website's violet-tinted night (266°), on the product's steps so
 * the frame, the islands and the cards read apart: frame 4.5%, islands
 * 10.5%, cards 13.5%, menus 18.5%, hover 22%, borders 25.5% (the site's
 * `#16131a`, 8.8%, sits between the frame and the islands). Peach champagne
 * `#F9BB91` as the primary, warm ivory text.
 * Light: a beige canvas instead of neutral grey, a copper primary `#A75D35`
 * (the peach cannot carry text on light; 4.8:1 under its ivory text), obsidian
 * text.
 *
 * From the charter v1.5.0 (`timon-skills/charter`), merged in without touching
 * the app's own keys: `--primary-text` (`#94441C` in light, 5.6:1 or more on
 * every surface), `--primary-glow`, `--foreground-2`, `--faint-foreground`,
 * an `--input` outline at 3:1 or more on surfaces 0 to 3, `--destructive`,
 * `--success`, `--warning`, the agent states `--state-*`, the tag hues
 * `--tag-*{,-ink}`, the mission kinds `--kind-*{,-ink}`, the islands'
 * 20px radius (`--radius-island`, read as `--timon-island-radius`), the pill
 * radius of controls and chips (`--radius-control`, `--radius-chip`), the type
 * scale `--text-{display,h1,h2,title,body,ui,small,micro,figure}` (CSS `font`
 * shorthands on the app's Inter `--font-sans`) and `--emphasis-weight`.
 * From the charter v1.6.0, the "horizon light" signature: `--glow-warm`,
 * the hover well `--well`, the selection mark (`--selection-mark-*`,
 * `--indicator-fill`, `--indicator-glow`) and the quota ring's measures
 * (`--quota-ring-*`), and the cards' 14px radius (`--radius-card`); its
 * gradients, the scene backdrop and the decision lights among them, live in
 * GLOW, below.
 *
 * The app paints a copy of TOKENS in its floor before hydration, so the page
 * never shows the product palette first
 * (`app/src/plugins-client/theme-timon-floor.ts`); a test keeps the two equal.
 * Tokens left out (agenda hues, syntax palette but its background, info) come
 * from the product floor.
 */
const TOKENS = `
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
`

/**
 * The charter v1.6.0 diffuse lights, the "horizon light": `--backdrop-calm`
 * (a low warm horizon from `--glow-warm`, a cool reflection upper right) and
 * `--indicator-wash` under a selected tab. The calm backdrop is on `body` and
 * also on each main page canvas (`.timon-horizon-canvas` in globals.css),
 * because the opaque island that holds a page would otherwise hide it; no
 * light behind a whole page goes past 18%. The scene lights are scoped, never
 * on `body`: `--backdrop-scene` behind a hero scene (its horizon is meant to
 * be bright), `--composer-horizon` rising behind the composer and at the foot
 * of the Cockpit board, `--island-lit` on an island that waits for a
 * decision, `--state-panel-glow` under a state panel and `--mascot-shadow`
 * under the mascot, `--kanban-column-live` at the foot of a Kanban column
 * where agents work. Never in the floor: the gradients arrive
 * with the plugin, the product floor keeps `none`. The lights are static, so
 * every one turns off only when the system asks for less transparency (the
 * scene falls back to the plain island surface, the mascot keeps its contact
 * shadow): the hierarchy then holds by the surfaces alone.
 */
const GLOW = `
:root {
    --indicator-wash: radial-gradient(ellipse 80% 70% at 50% 100%, hsl(var(--primary) / 0.14), transparent 75%);
    --backdrop-calm: radial-gradient(ellipse 84% 40% at 50% 104%, hsl(var(--glow-warm) / 0.18), transparent 74%), radial-gradient(ellipse 68% 54% at 88% -8%, rgba(112, 78, 176, 0.18), transparent 72%);
    --backdrop-scene: radial-gradient(ellipse 42% 1.1% at 50% 50%, rgba(255, 232, 206, 0.78), transparent), radial-gradient(ellipse 66% 8% at 50% 50%, rgba(250, 170, 110, 0.48), transparent 76%), radial-gradient(ellipse 98% 32% at 50% 50%, rgba(214, 112, 74, 0.26), transparent 72%), radial-gradient(ellipse 132% 64% at 50% 50%, rgba(112, 58, 96, 0.38), transparent 72%), radial-gradient(ellipse 56% 48% at 84% -4%, rgba(88, 64, 138, 0.28), transparent 70%), linear-gradient(#120f18 0%, #1a1521 50%, #0b090f 50%, #0e0c12 100%);
    --composer-horizon: radial-gradient(ellipse 56% 58% at 50% 102%, rgba(255, 214, 176, 0.28), transparent 68%), radial-gradient(ellipse 84% 96% at 50% 108%, rgba(240, 150, 96, 0.20), transparent 74%), radial-gradient(ellipse 104% 114% at 50% 112%, rgba(112, 58, 96, 0.22), transparent 76%);
    --island-lit: radial-gradient(ellipse 60% 80% at 22% 125%, hsl(var(--state-waiting, var(--warning)) / 0.15), transparent);
    --state-panel-glow: radial-gradient(ellipse 50% 3% at 50% 100%, rgba(255, 226, 196, 0.6), transparent), radial-gradient(ellipse 70% 46% at 50% 100%, rgba(250, 170, 110, 0.3), transparent 72%), radial-gradient(ellipse 100% 90% at 50% 100%, rgba(112, 58, 96, 0.3), transparent 72%);
    --mascot-shadow: radial-gradient(closest-side, rgb(5 2 8 / 0.45), transparent);
    --kanban-column-live: radial-gradient(ellipse 90% 26% at 50% 100%, hsl(var(--state-working, var(--primary)) / 0.16), transparent);
}
:root.light {
    --indicator-wash: radial-gradient(ellipse 80% 70% at 50% 100%, hsl(var(--primary) / 0.10), transparent 75%);
    --backdrop-calm: radial-gradient(ellipse 84% 40% at 50% 104%, rgba(240, 150, 96, 0.18), transparent 74%), radial-gradient(ellipse 64% 48% at 88% -8%, rgba(214, 156, 120, 0.14), transparent 72%);
    --backdrop-scene: radial-gradient(ellipse 52% 2.2% at 50% 50%, rgba(255, 250, 240, 0.96), transparent), radial-gradient(ellipse 112% 42% at 50% 50%, rgba(247, 178, 120, 0.56), transparent 70%), linear-gradient(#efe0d2 0%, #f6e0cb 50%, #ead6c2 50%, #e2d2c0 100%);
    --composer-horizon: radial-gradient(ellipse 64% 76% at 50% 104%, rgba(247, 178, 120, 0.34), transparent 72%), radial-gradient(ellipse 94% 104% at 50% 110%, rgba(236, 158, 104, 0.20), transparent 76%);
    --island-lit: radial-gradient(ellipse 60% 80% at 22% 125%, hsl(var(--state-waiting, var(--warning)) / 0.14), transparent);
    --state-panel-glow: radial-gradient(ellipse 60% 4% at 50% 100%, rgba(255, 250, 240, 0.95), transparent), radial-gradient(ellipse 90% 70% at 50% 100%, rgba(247, 178, 120, 0.42), transparent 72%);
    --mascot-shadow: radial-gradient(closest-side, rgb(66 46 36 / 0.2), transparent);
    --kanban-column-live: radial-gradient(ellipse 90% 26% at 50% 100%, hsl(var(--state-working, var(--primary)) / 0.12), transparent);
}
body {
    background-image: var(--backdrop-calm);
    background-attachment: fixed;
}
@media (prefers-reduced-transparency: reduce) {
    :root, :root.light {
        --indicator-wash: none;
        --backdrop-calm: none;
        --backdrop-scene: hsl(var(--surface-0));
        --island-lit: none;
        --state-panel-glow: none;
        --kanban-column-live: none;
        --composer-horizon: none;
    }
}
`

function TimonTheme() {
  return React.createElement('style', {
    id: 'timon-theme-timon',
    dangerouslySetInnerHTML: { __html: TOKENS + GLOW },
  })
}

export function apply(ctx) {
  return ctx.slots.register({ slot: 'theme' }, TimonTheme)
}
