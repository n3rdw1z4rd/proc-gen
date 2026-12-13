# SMOKE_UI.md: moving this repo from smoke-ui to `@n3rdw1z4rd/core`

`@n3rdw1z4rd/smoke-ui`, `@n3rdw1z4rd/smoke-ui-components` and `@n3rdw1z4rd/smoke-ui-node-graph` have
moved into `@n3rdw1z4rd/core`, and the old packages are being deprecated. This file says what this
repo needs to change. It was written from a read of the code; nothing here has been changed yet.
Delete this file in the PR that finishes the work.

Written 2026-12-13, against `dev` at `d9a6e70`.

## Before you start

- **Core needs a release with smoke-ui in it.** The merge is on core's branch
  [`claude/merge-smoke-ui`](https://github.com/n3rdw1z4rd/core/tree/claude/merge-smoke-ui), not yet
  released. Use the first core version after 0.26.2 that includes it; the owner publishes core and
  picks the version, so don't bump or publish anything yourself. To try it before then, build core
  from that branch (`npm ci && npm run build`) and `npm link` it, or install `file:` a packed copy
  (`npm pack`): core has no `prepare` script, so installing straight from GitHub gets no `dist/`.
- **Reference:** core's docs site, https://n3rdw1z4rd.github.io/core/ (in core's repo: `docs/`,
  run with `npm run docs`): the smoke-ui pages (`docs/smoke-ui/`), the graph editor
  (`docs/graph/editor.md`) and the API reference. Also `src/smoke-ui/components/CONSOLIDATION.md`
  (the plan for shared components, and which app copies they replace).
- **Don't change versions** in this repo's `package.json`; the owner handles versioning.

## 1. Switch packages

**Dependencies**
- `package.json`: remove `@n3rdw1z4rd/smoke-ui` and `@n3rdw1z4rd/smoke-ui-components`; keep `@n3rdw1z4rd/core` and raise it to the release with smoke-ui.

**JSX:** in `tsconfig.json`, set `"jsxImportSource": "@n3rdw1z4rd/core"` (keep `"jsx": "react-jsx"`).

**Vite:** in `vite.config.ts`, import the plugin as
`import { smoke } from '@n3rdw1z4rd/core/smoke-ui/vite-plugin';` (still `plugins: [smoke()]`).

**Imports** (13 files; 12 `computed(` calls become `Signal.computed(`):

| File | Now | Becomes |
|---|---|---|
| `src/buffer-geometry/index.tsx` | `{ Signal }` from `@n3rdw1z4rd/smoke-ui` | `Signal` from `@n3rdw1z4rd/core` |
| `src/buffer-geometry/index.tsx` | `{ Panel }` from `@n3rdw1z4rd/smoke-ui-components` | the same names from `@n3rdw1z4rd/core/smoke-ui/components` |
| `src/common/scene.tsx` | `{ computed, Signal }` from `@n3rdw1z4rd/smoke-ui` | `Signal` from `@n3rdw1z4rd/core` (`computed(fn)` → `Signal.computed(fn)`) |
| `src/common/scene.tsx` | `{ COLOR_BG, COLOR_FG, COLOR_FG_MUTED, FONT_MONO, FONT_SIZE_SM, RADIUS_SM, SPACING_SM }` from `@n3rdw1z4rd/smoke-ui-components` | the same names from `@n3rdw1z4rd/core/smoke-ui/components` |
| `src/common/stats.tsx` | `{ Signal }` from `@n3rdw1z4rd/smoke-ui` | `Signal` from `@n3rdw1z4rd/core` |
| `src/ui/Button.tsx` | `{ Signal }` from `@n3rdw1z4rd/smoke-ui` | `Signal` from `@n3rdw1z4rd/core` |
| `src/ui/Button.tsx` | `{ COLOR_ACCENT, COLOR_BG, COLOR_BG_ELEVATED, COLOR_BORDER, COLOR_FG, RADIUS_SM, SPACING_SM }` from `@n3rdw1z4rd/smoke-ui-components` | the same names from `@n3rdw1z4rd/core/smoke-ui/components` |
| `src/ui/Choices.tsx` | `{ computed, type Signal }` from `@n3rdw1z4rd/smoke-ui` | `Signal` from `@n3rdw1z4rd/core` (`computed(fn)` → `Signal.computed(fn)`) |
| `src/ui/Choices.tsx` | `{ COLOR_ACCENT, COLOR_BG, COLOR_BG_ELEVATED, COLOR_BORDER, COLOR_FG, RADIUS_SM, Row, SPACING_SM }` from `@n3rdw1z4rd/smoke-ui-components` | the same names from `@n3rdw1z4rd/core/smoke-ui/components` |
| `src/ui/NumberField.tsx` | `{ computed, type Signal }` from `@n3rdw1z4rd/smoke-ui` | `Signal` from `@n3rdw1z4rd/core` (`computed(fn)` → `Signal.computed(fn)`) |
| `src/ui/NumberField.tsx` | `{ COLOR_BG_ELEVATED, COLOR_BORDER, COLOR_FG, RADIUS_SM, Row }` from `@n3rdw1z4rd/smoke-ui-components` | the same names from `@n3rdw1z4rd/core/smoke-ui/components` |
| `src/ui/Section.tsx` | `{ COLOR_FG_MUTED, SPACING_SM }` from `@n3rdw1z4rd/smoke-ui-components` | the same names from `@n3rdw1z4rd/core/smoke-ui/components` |
| `src/ui/SeedField.tsx` | `{ computed, type Signal }` from `@n3rdw1z4rd/smoke-ui` | `Signal` from `@n3rdw1z4rd/core` (`computed(fn)` → `Signal.computed(fn)`) |
| `src/ui/SeedField.tsx` | `{ COLOR_BG_ELEVATED, COLOR_BORDER, COLOR_FG, RADIUS_SM, Row, SPACING_XS }` from `@n3rdw1z4rd/smoke-ui-components` | the same names from `@n3rdw1z4rd/core/smoke-ui/components` |
| `src/ui/Slider.tsx` | `{ computed, type Signal }` from `@n3rdw1z4rd/smoke-ui` | `Signal` from `@n3rdw1z4rd/core` (`computed(fn)` → `Signal.computed(fn)`) |
| `src/ui/Slider.tsx` | `{ COLOR_ACCENT, COLOR_FG_MUTED, Row, SPACING_SM }` from `@n3rdw1z4rd/smoke-ui-components` | the same names from `@n3rdw1z4rd/core/smoke-ui/components` |
| `src/ui/Stat.tsx` | `{ Signal }` from `@n3rdw1z4rd/smoke-ui` | `Signal` from `@n3rdw1z4rd/core` |
| `src/ui/Stat.tsx` | `{ COLOR_FG_MUTED, Row }` from `@n3rdw1z4rd/smoke-ui-components` | the same names from `@n3rdw1z4rd/core/smoke-ui/components` |
| `src/ui/Toggle.tsx` | `{ computed, type Signal }` from `@n3rdw1z4rd/smoke-ui` | `Signal` from `@n3rdw1z4rd/core` (`computed(fn)` → `Signal.computed(fn)`) |
| `src/ui/Toggle.tsx` | `{ COLOR_ACCENT, COLOR_BORDER, COLOR_FG, Row }` from `@n3rdw1z4rd/smoke-ui-components` | the same names from `@n3rdw1z4rd/core/smoke-ui/components` |
| `src/ui/visibility.ts` | `{ computed, type Signal }` from `@n3rdw1z4rd/smoke-ui` | `Signal` from `@n3rdw1z4rd/core` (`computed(fn)` → `Signal.computed(fn)`) |
| `vite.config.ts` | `smoke` from `@n3rdw1z4rd/smoke-ui/vite-plugin` | `smoke` from `@n3rdw1z4rd/core/smoke-ui/vite-plugin` |

`src/ui/*` is in the table above, but don't rewrite those imports: the whole folder goes (step 3).

**Docs:** `docs/WORKBENCH.md` describes smoke-ui and smoke-ui-components as separate packages (the
stack list, the `jsxImportSource` line, `src/ui`'s purpose). Update it to core's entry points:
`@n3rdw1z4rd/core` (`Signal`, `Signal.computed`), `@n3rdw1z4rd/core/smoke-ui/components`. Its
"smoke-ui pitfalls" still hold.

## 2. Behaviour to check

- **There is one `Signal` now.** smoke-ui's `Signal` and core's were two classes; core's `Signal` now does the dependency tracking that `Signal.computed` and JSX bindings use, so a core `Signal` can be bound in JSX and read inside a computed. Code that kept the two apart (or converted one into the other) can stop.
- **A computed value is read-only.** `Signal.computed` returns a `ComputedSignal`, whose `set()` throws (it used to accept the value until the next recalculation overwrote it). Checked for this repo: nothing calls `set()` on a computed value.
- **The default theme** is now applied when the first component renders, not on import (core's modules are marked side-effect free, so a bundler drops import-time code). It only fills in `--smoke-*` values the page hasn't set, so a `setTheme()` call before the first render is kept. If any stylesheet here reads `--smoke-*` variables *before* a component has rendered, call `ensureTheme()` (from `@n3rdw1z4rd/core/smoke-ui/components`) at startup.
- **`Slider`'s readout** was a fixed 36px span; the range now stretches to fill its row and the readout is at least 3.5em and muted. Props are unchanged (`format` is new and optional). Look at every panel with sliders.
- `unmount(node)` still runs cleanups and detaches the whole subtree, as before.

## 3. Replace this repo's own copies with shared components

- **Available in core now**: all of `src/ui` (`Slider`, `Choices`, `Button`, `Stat`, `NumberField`, `SeedField`,
  `Toggle`, `Section`, `visibleWhen`). They moved into core from here, nearly unchanged; delete
  `src/ui` and import them from `@n3rdw1z4rd/core/smoke-ui/components`. Small differences: `Choices`
  infers its type from `signal` only, `Stat` is generic over string/number types, `Button` releases its
  `disabled` binding on `unmount`.
- **Not in core yet**: `createPerfOverlay` in `src/common/scene.tsx` (its folding readout is a candidate for a
  shared component; CONSOLIDATION.md, candidate 4). Keep it here.

## 4. Check

- `npm run build` (type-check included) passes, with no `@n3rdw1z4rd/smoke-ui` left:
  `grep -rn "smoke-ui" src` should only find `@n3rdw1z4rd/core/smoke-ui...` imports.
- Run `npm run dev` and look at the buffer-geometry demo's panel (sliders with formatted readouts, the toggle) and the perf overlay.
