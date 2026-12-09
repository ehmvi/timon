/**
 * The Timon mark, the "T" of the 2026 brand system, and its wordmark. They
 * carry no colour: the screen paints them (`currentColor`).
 *
 * Both come from the creator's vector files (`timon-skills/charter/assets/logo/`
 * `timon-mark.svg` and `timon-wordmark.svg`). Those files draw at the
 * coordinates of the original artboard and shift the drawing with a
 * `<g transform="translate(…)">`; here the shift is applied to the
 * coordinates themselves, so each `d` is usable as is in a `viewBox` that
 * starts at `0 0`, and every point stays inside it.
 */
export const TIMON_MARK = Object.freeze({
  viewBox: '0 0 214.2 137',
  /** Width over height: what a fixed height gives in width. */
  ratio: 214.2 / 137,
  d: 'M211.58 0.07H32.97c-5 0 -9.57 2.86 -11.75 7.36l-20.47 42.21c-2.1 4.33 1.04 9.36 5.85 9.38l28.81 0.08c4.84 0.01 9.57 -1.45 13.55 -4.21c9.54 -6.59 15.26 -23.67 42.17 -23.67l80.52 -0.21c16.23 0 27.25 -7.57 33.79 -15.23c-7.83 10.57 -12.99 21.79 -45.24 21.79l-68.49 0.45c-15.19 0.09 -28.98 15.48 -35.25 28.84l-29.9 61.5c-0.06 0.13 -0.12 0.27 -0.16 0.41c-1.11 4.12 2 8.22 6.31 8.22l41.45 -0.07c4.73 0 9.08 -2.57 11.38 -6.7l23.98 -49.26c6.4 -11.69 14.84 -21.84 30.98 -21.84l38.55 -0.05c5 0 9.56 -2.87 11.74 -7.38l23.05 -47.71c0.99 -1.71 -0.23 -3.91 -2.26 -3.91Z',
});

/**
 * The word "TIMON", drawn as five shapes, one per letter. Kept apart rather
 * than joined in one `d`: the O has a counter, and separate paths cannot
 * cut holes in their neighbours.
 *
 * In the full logo (`timon-logo-full.svg`) the word is set 10.6 units after
 * the mark and 28.3 units below its top, the mark being 137 units tall:
 * `TIMON_LOCKUP` gives those offsets.
 */
export const TIMON_WORDMARK = Object.freeze({
  viewBox: '0 0 558.3 94',
  ratio: 558.3 / 94,
  paths: Object.freeze([
    'M404.06 8.57c-17.52 -11.3 -46.02 -9.97 -65.78 -4.19c-23.02 6.74 -41.94 23.22 -48.32 46.65c-1.98 7.3 -1.82 14.79 1.19 21.72c6.95 16.02 27.01 20.62 43.91 21.12c15.21 0.45 29.67 -2.06 43.23 -7.93c19.56 -8.47 34.07 -24.79 38.52 -45.76c2.78 -13.12 -1.46 -24.33 -12.75 -31.61ZM378.6 55.42c-8.97 10.39 -21.2 15.86 -34.73 16.04c-5.5 0.07 -10.68 -0.27 -15.75 -2.2c-5.92 -2.25 -9.29 -7.7 -8.59 -14.11c0.61 -5.57 2.7 -10.66 5.93 -15.34c6.56 -9.52 16.58 -15.82 27.98 -18.04c9.21 -1.79 24.01 -1.93 30.62 4.12c7.75 7.09 1.44 21.55 -5.45 29.53Z',
    'M527.11 2.04L502.22 56.66L497.61 47.72L474.26 2.04L446.52 2.04L406.48 91.93L437.22 91.93L461.44 38.04L489.02 91.93L516.69 91.93L558.3 2.04L527.11 2.04Z',
    'M126.61 2.04L83.41 91.93L114.65 91.93L157.03 2.04L126.61 2.04Z',
    'M103.18 22.31l10.75 -20.26h-102.64l-11.26 20.26h39.16l-33.93 68.5c0.29 0.52 0.8 0.95 1.32 1.15l27.62 -0.03c2.05 -0.02 2.75 -1.15 3.65 -3.1l30.78 -66.52h34.56Z',
    'M265.68 2.04L215.43 43.69L204.47 2.04L174.11 2.04L131.9 91.93L162.2 91.93L185.62 37.96L196.15 74.35L210.96 74.35L254.41 37.64L229.65 91.93L260.43 91.93L301 2.04L265.68 2.04Z',
  ]),
});

/** Where the wordmark sits next to the mark, in the mark's units (137 tall). */
export const TIMON_LOCKUP = Object.freeze({ gap: 10.6, top: 28.3 });
