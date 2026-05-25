---
name: fluid-sizing
description: Pure CSS/JS fluid responsive sizing system. Generates viewport-proportional clamp() values for font sizes, spacing, and any CSS length property. Consistent across containers and files, WCAG-compliant, zero dependencies.
author: minggaa
---

# Fluid Sizing System

## Initial Response

When this skill is first invoked without a specific question, respond only with:

> **Fluid Sizing** — I can generate viewport-proportional `clamp()` values for any CSS size. Give me a target pixel size and I'll produce a formula that scales smoothly from mobile to desktop, stays consistent regardless of container nesting, and respects browser zoom for accessibility. I can also set up a full type/spacing scale for a project.

Do not provide any other information until the user asks a question.

---

## 1. The Problem This Solves

### Container-relative units (`cqw`) break cross-file consistency

`cqw` (container query width) is relative to the nearest container's inline size. A heading set to `5cqw` inside a full-width section produces a completely different computed size than the same `5cqw` inside a sidebar or a nested card. This makes `cqw` unsuitable as a global fluid sizing unit.

### Viewport units (`vw`) are globally consistent

`1vw` always equals 1% of the viewport width, regardless of DOM nesting depth or container size. This is the correct base unit for fluid sizing that must remain consistent across files, components, and containers.

### The zoom/accessibility problem with pure `vw`

When a user zooms to 200%, the browser halves the effective viewport width. Text sized purely in `vw` *shrinks* instead of growing — a WCAG 1.4.4 "Resize Text" failure.

**The fix:** Combine `rem` (which scales with zoom) and `vw` (which scales with viewport) in a `clamp()` expression. The `rem`-based min/max values catch the text at zoom boundaries and ensure it scales up when the user zooms in.

---

## 2. The Core Formula

Given two anchor points:
- **Design size:** `S_max` px at viewport `V_max` px (e.g., 36px at 1440px)
- **Minimum size:** `S_min` px at viewport `V_min` px (e.g., 22px at 320px)

### Step-by-step calculation

```
slope     = (S_max - S_min) / (V_max - V_min)
slope_vw  = slope * 100
intercept = S_max - (slope * V_max)          // in px
intercept_rem = intercept / 16               // convert to rem (base 16px)
min_rem   = S_min / 16
max_rem   = S_max / 16
```

### Result

```css
font-size: clamp({min_rem}rem, {intercept_rem}rem + {slope_vw}vw, {max_rem}rem);
```

### Worked example: 36px heading at 1440px, minimum 22px at 320px

```
slope     = (36 - 22) / (1440 - 320) = 14 / 1120 = 0.0125
slope_vw  = 0.0125 * 100 = 1.25
intercept = 36 - (0.0125 * 1440) = 36 - 18 = 18 px
intercept_rem = 18 / 16 = 1.125
min_rem   = 22 / 16 = 1.375
max_rem   = 36 / 16 = 2.25
```

```css
font-size: clamp(1.375rem, 1.125rem + 1.25vw, 2.25rem);
```

**Behavior:**
| Viewport | Computed size |
|----------|--------------|
| 320px    | 22px (min)   |
| 768px    | 27.6px       |
| 924px    | 29.55px      |
| 1440px   | 36px (max)   |

At 200% zoom on a 1440px screen, effective viewport = 720px, but `1.375rem` = 44px (rem doubled by zoom) — text scales up correctly.

---

## 3. Why `rem`, Not `px`, in the Clamp

| Unit in clamp | Zoom behavior | WCAG 1.4.4 |
|---------------|---------------|-------------|
| All `px`      | Text does NOT scale with zoom | FAIL |
| All `vw`      | Text SHRINKS on zoom | FAIL |
| `rem` + `vw`  | `rem` scales with zoom, `vw` provides fluid range | PASS |

**Always use `rem` for the min, max, and intercept. Use `vw` only for the slope.**

---

## 4. The CSS Custom Property System

For any project, define fluid sizes as CSS custom properties on `:root`. This gives you a single source of truth that works identically in every file.

### Viewport configuration

```css
:root {
  /*
   * Fluid sizing system
   * Design viewport: 1440px | Minimum viewport: 320px
   * All values use clamp(rem, rem + vw, rem) for zoom accessibility
   */

  /* ---- Type scale ---- */
  --fs-xs:   clamp(0.75rem,  0.7054rem + 0.2232vw, 0.875rem);    /* 12 → 14 */
  --fs-sm:   clamp(0.8125rem, 0.7277rem + 0.4241vw, 1.05rem);    /* 13 → 16.8 */
  --fs-base: clamp(0.9375rem, 0.8527rem + 0.4241vw, 1.175rem);   /* 15 → 18.8 */
  --fs-lg:   clamp(1.125rem, 1.0045rem + 0.6027vw, 1.4625rem);   /* 18 → 23.4 */
  --fs-xl:   clamp(1.375rem, 1.125rem  + 1.25vw,   2.25rem);     /* 22 → 36 */
  --fs-2xl:  clamp(1.75rem,  1.3036rem + 2.2321vw, 3rem);        /* 28 → 48 */
  --fs-3xl:  clamp(2.25rem,  1.6071rem + 3.2143vw, 4rem);        /* 36 → 64 */
  --fs-4xl:  clamp(2.75rem,  1.8036rem + 4.7321vw, 5.25rem);     /* 44 → 84 */

  /* ---- Spacing scale ---- */
  --sp-xs:   clamp(0.25rem,  0.2143rem + 0.1786vw, 0.375rem);    /* 4 → 6 */
  --sp-sm:   clamp(0.5rem,   0.4286rem + 0.3571vw, 0.75rem);     /* 8 → 12 */
  --sp-md:   clamp(0.75rem,  0.5357rem + 1.0714vw, 1.5rem);      /* 12 → 24 */
  --sp-lg:   clamp(1rem,     0.7143rem + 1.4286vw, 2rem);        /* 16 → 32 */
  --sp-xl:   clamp(1.5rem,   1.0714rem + 2.1429vw, 3rem);        /* 24 → 48 */
  --sp-2xl:  clamp(2rem,     1.4286rem + 2.8571vw, 4rem);        /* 32 → 64 */
  --sp-3xl:  clamp(3rem,     2.1429rem + 4.2857vw, 6rem);        /* 48 → 96 */
}
```

### Usage

```css
h1 { font-size: var(--fs-3xl); }
h2 { font-size: var(--fs-2xl); }
h3 { font-size: var(--fs-xl); }
p  { font-size: var(--fs-base); }

.section { padding: var(--sp-xl) var(--sp-lg); }
.card    { gap: var(--sp-md); }
```

This works identically whether the element is at the root, inside a container, inside a shadow DOM, or in a completely separate HTML file — because `vw` and `rem` are always resolved against the viewport and root font size respectively.

---

## 5. JavaScript Utility — Generate Any Fluid Value

When you need a one-off size that isn't in the scale, use this function:

```js
/**
 * Generate a CSS clamp() value for fluid sizing.
 *
 * @param {number} maxPx    - Desired size in px at the max viewport (design size)
 * @param {number} minPx    - Desired size in px at the min viewport
 * @param {number} maxVw    - Max viewport width in px (default: 1440)
 * @param {number} minVw    - Min viewport width in px (default: 320)
 * @param {number} basePx   - Root font size in px for rem conversion (default: 16)
 * @returns {string}        - CSS clamp() expression
 */
function fluid(maxPx, minPx, maxVw = 1440, minVw = 320, basePx = 16) {
  const slope = (maxPx - minPx) / (maxVw - minVw);
  const slopeVw = +(slope * 100).toFixed(4);
  const intercept = +(maxPx - slope * maxVw).toFixed(4);
  const interceptRem = +(intercept / basePx).toFixed(4);
  const minRem = +(minPx / basePx).toFixed(4);
  const maxRem = +(maxPx / basePx).toFixed(4);
  return `clamp(${minRem}rem, ${interceptRem}rem + ${slopeVw}vw, ${maxRem}rem)`;
}
```

### Usage examples

```js
fluid(36, 22)           // "clamp(1.375rem, 1.125rem + 1.25vw, 2.25rem)"
fluid(48, 28)           // "clamp(1.75rem, 1.3036rem + 2.2321vw, 3rem)"  (--fs-2xl equivalent)
fluid(16, 14)           // "clamp(0.875rem, 0.8393rem + 0.1786vw, 1rem)" (body text)
fluid(64, 32, 1920, 375) // Custom viewport range for ultra-wide designs
```

### Build-time variant (Node.js / CSS preprocessor)

For generating CSS at build time without runtime JS:

```js
// generate-fluid-css.js — run with: node generate-fluid-css.js > fluid.css
const sizes = {
  '--fs-xs':   [14, 12],
  '--fs-sm':   [16.8, 13],
  '--fs-base': [18.8, 15],
  '--fs-lg':   [23.4, 18],
  '--fs-xl':   [36, 22],
  '--fs-2xl':  [48, 28],
  '--fs-3xl':  [64, 36],
  '--fs-4xl':  [84, 44],
};

function fluid(maxPx, minPx, maxVw = 1440, minVw = 320, basePx = 16) {
  const slope = (maxPx - minPx) / (maxVw - minVw);
  const slopeVw = +(slope * 100).toFixed(4);
  const intercept = +(maxPx - slope * maxVw).toFixed(4);
  const interceptRem = +(intercept / basePx).toFixed(4);
  const minRem = +(minPx / basePx).toFixed(4);
  const maxRem = +(maxPx / basePx).toFixed(4);
  return `clamp(${minRem}rem, ${interceptRem}rem + ${slopeVw}vw, ${maxRem}rem)`;
}

let css = ':root {\n';
for (const [name, [max, min]] of Object.entries(sizes)) {
  css += `  ${name}: ${fluid(max, min)};\n`;
}
css += '}\n';
console.log(css);
```

---

## 6. Shorthand: "I Want X px at 1440px" Quick Formula

If you just want a size to scale proportionally and don't want to pick a separate minimum, use a **default scale factor** of 0.6 (the element will be 60% of its design size at the 320px viewport):

```js
function fluidAuto(designPx, scaleFactor = 0.6) {
  return fluid(designPx, designPx * scaleFactor);
}

fluidAuto(36)  // 36px at 1440, 21.6px at 320
fluidAuto(24)  // 24px at 1440, 14.4px at 320
fluidAuto(48)  // 48px at 1440, 28.8px at 320
```

The 0.6 factor works well for most content. Adjust per use case:
- **0.5** — aggressive scaling (large display headings)
- **0.6** — balanced default (headings, subheadings)
- **0.7** — conservative scaling (body text, UI labels)
- **0.85** — minimal scaling (small text, captions)

---

## 7. Applying to Non-Font Properties

The same `clamp()` pattern works for any CSS length: padding, margin, gap, width, height, border-radius, etc.

```css
.hero {
  padding-block: clamp(2rem, 1.4286rem + 2.8571vw, 4rem);  /* 32 → 64 */
  border-radius: clamp(0.5rem, 0.3571rem + 0.7143vw, 1rem); /* 8 → 16 */
}

.icon {
  width: clamp(1.25rem, 1.0714rem + 0.8929vw, 1.875rem);   /* 20 → 30 */
  height: clamp(1.25rem, 1.0714rem + 0.8929vw, 1.875rem);
}
```

---

## 8. How Production Sites Handle This

### Utopia (utopia.fyi) — The gold standard
- Pre-calculates a full type scale + spacing scale between two viewport anchors
- Uses `clamp(rem, rem + vw, rem)` — the exact pattern in this system
- Pairs with modular scale ratios (e.g., 1.2 minor third, 1.333 perfect fourth)
- Used by: Gov.uk, Clearleft, many agency/studio sites

### Every Layout
- Uses CSS custom properties with a modular ratio (`--ratio: 1.5`)
- Derives scale steps multiplicatively: `--s1: calc(var(--s0) * var(--ratio))`
- Less fluid (ratio-based stepping) but excellent for algorithmic consistency

### Tailwind CSS v4
- Does NOT use fluid typography internally
- Uses fixed `rem` values with breakpoint variants (`md:text-lg`)
- Fluid sizing requires custom CSS or plugins
- Tailwind's approach is "step-based responsive", not "fluid responsive"

### Linear, Vercel, Stripe (modern SaaS)
- Use `clamp()` with `vw` for hero/display text
- Body text stays at fixed `rem` (fluid scaling below ~18px is imperceptible)
- Spacing uses fluid `clamp()` aggressively (padding, gaps, margins)

### Common patterns across all:
1. **`vw` for the fluid component, `rem` for min/max** — universal
2. **Two-anchor linear interpolation** — everyone uses the same math
3. **Fluid for large sizes, fixed for small sizes** — body text rarely needs fluid scaling
4. **CSS custom properties** as the delivery mechanism — never inline `clamp()` directly on elements

---

## 9. Implementation Checklist

When applying this system to a project:

- [ ] Define viewport anchors: `V_min` (usually 320px) and `V_max` (usually 1440px)
- [ ] Define a type scale (8-12 steps from `xs` to `4xl`)
- [ ] Define a spacing scale (6-8 steps from `xs` to `3xl`)
- [ ] Place all fluid custom properties on `:root` in one CSS file
- [ ] Link or `@import` that CSS file in every HTML file — single source of truth
- [ ] Use `var(--fs-*)` and `var(--sp-*)` everywhere instead of hardcoded sizes
- [ ] For one-off sizes, use the JS `fluid()` function to generate the `clamp()` value
- [ ] Test at 200% browser zoom to verify WCAG 1.4.4 compliance
- [ ] Test at 320px, 768px, 1024px, 1440px viewports

---

## 10. Quick Reference Card

### The formula
```
clamp(min_rem, intercept_rem + slope_vw, max_rem)

slope     = (maxPx - minPx) / (maxVp - minVp)
slope_vw  = slope * 100
intercept = maxPx - slope * maxVp
Convert px → rem by dividing by 16
```

### Rules
1. **Always `rem` for min/max/intercept** — enables zoom scaling
2. **Always `vw` for slope** — provides viewport-proportional scaling
3. **Never `cqw` for global consistency** — container-relative = inconsistent
4. **Never pure `vw` or pure `px`** — fails WCAG zoom requirements
5. **Use custom properties on `:root`** — single source of truth across all files
6. **Fluid for headings/spacing, fixed for body** — diminishing returns below 18px

### The function (copy-paste ready)
```js
function fluid(max, min, maxVw=1440, minVw=320, base=16) {
  const s = (max-min)/(maxVw-minVw), v = +(s*100).toFixed(4);
  const i = +((max-s*maxVw)/base).toFixed(4);
  return `clamp(${+(min/base).toFixed(4)}rem, ${i}rem + ${v}vw, ${+(max/base).toFixed(4)}rem)`;
}
```
