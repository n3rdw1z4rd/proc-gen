# proc-gen workbench: brief

A brief for building this repo into a **procedural generation workbench**: a site where each kind of
content (planets, dungeons, terrain, asteroid fields, props, creatures) has a generator you tune
with controls and a seed, preview live, and export, either as params a game regenerates from or as
baked assets.

Written 2026-12-13, at `dev` commit `b13c62d`. The owner is n3rdw1z4rd; they'll steer this from
their phone, so keep each phase reviewable on its own.

## How to work

- Branch from `dev`. One phase per pull request into `dev`; stop after each phase for review.
- `npm run build` (`tsc && vite build`) must pass. Check every change in the running app
  (`npm run dev`), not just the type-checker: look at it, use the controls, read the console.
- Decisions this brief makes by default are marked **Default**. Follow them unless the owner says
  otherwise; if something forces a different choice, say so in the PR rather than working around it.
- Don't publish packages or touch other repos. If core or smoke-ui-components needs a change, write
  it up in the PR (what, and why) for the owner to make.

## The repo today

Vite + TypeScript, ESM. JSX is smoke-ui's (`jsxImportSource: @n3rdw1z4rd/smoke-ui`, through the
`smoke()` Vite plugin). `tsconfig` has `noUnusedLocals`, `noUnusedParameters`,
`erasableSyntaxOnly` (so no constructor parameter properties or enums) and `verbatimModuleSyntax`
(type-only imports need `import type`). Files or folders starting with `_` are ignored by both
`tsconfig` and git.

```
src/
  main.tsx              entry: imports one demo (comment the others)
  common/
    scene.tsx           createBasicScene(): Renderer, camera, OrbitControls, lights, grid, Clock,
                        and a foldable performance overlay (createPerfOverlay). start(update) runs the
                        loop; update can return values to show in the overlay.
    noise.ts            FractalParams, fbm2d/fbm3d, seededNoise2D/3D (shared rng!), applyFbmToMap
    stats.tsx           simple fps readout, used only by the shaders demo
  ui/                   smoke-ui controls not yet in smoke-ui-components: Slider (format), Choices,
                        Toggle, Button, NumberField, SeedField, Section, Stat, visibleWhen.
                        See src/ui/README.md.
  buffer-geometry/      CubeSphereGeometry + fbm + a smoke-ui panel: effectively planet v0
  voxels/               dungeon (core GenerateRooms) rendered as textured voxels
  terrain-fun/          chunked terrain meshes; test1 uses a texture atlas, test2 a flat plane
  shaders/              raw WebGL2 full-screen shader (sphere), no three.js
public/                 texture atlases (minecraft-atlas.png, flourish-cc-by-nc-sa.png, ...)
```

Packages, all by the owner:

- `@n3rdw1z4rd/core`: `rng`/`Rng`, `Map2D`, `GenerateRooms`/`GenerateDoors`/`GenerateWalls`,
  `findPath`, math, `Clock`, `Input`, WebGL helpers. `@n3rdw1z4rd/core/three`: `Renderer`,
  `CubeSphereGeometry` (with `applyFractalBrownianMotion`), `AsteroidMesh`, `CreateStarfield`,
  `CreateSystemStar`, `ParticleSystem3d`, `TextureAtlas`, `VoxelMesh`, and the **schema system**
  (`defineComponent`, `FieldDef`, `componentToJson`, `applyFieldValue`).
- `@n3rdw1z4rd/smoke-ui`: `Signal`, `computed`, JSX that returns real DOM nodes.
- `@n3rdw1z4rd/smoke-ui-components`: `Panel`, `Row`, `Slider`, `Checkbox`, `Vec3Group`, `Tabs`,
  `Sheet`, `ask`/`confirmBox`/`alertBox`, `DockHost`/`Dock`/`DockLayout`, `scrubNumbers`, theme tokens.
  Its README documents docks in detail.

smoke-ui pitfalls, learned the hard way:

- No conditional rendering: show and hide by binding `style.display` (`visibleWhen(signal)`).
- JSX sets **attributes**: `disabled="false"` and `hidden="false"` still disable and hide. Set those
  as properties on the element instead.
- A `Signal` or `computed` can be bound to a text child, an attribute or a style value.

## The design

### A generator is params in, content out

```ts
interface Generator<P, Output> {
    id: string;                     // 'planet', 'dungeon', ...
    label: string;
    version: number;                // bump when the same params + seed would give different output
    params: ComponentType<P>;       // core schema: defineComponent(`gen.${id}`, fields, null)
    generate(params: P, seed: number): Output;      // pure and deterministic, no DOM
    preview: PreviewFactory<Output>;               // builds and updates the view
    exports?: Exporter<Output>[];                   // baked assets: glTF, PNG, JSON
}
```

- **Default:** generators live in `src/generators/<id>/`, split into `generate.ts` (pure: imports only
  core, three and simplex-noise; no DOM, no smoke-ui) and `preview.tsx`. That keeps `generate.ts`
  ready to move into a package later. Where they end up (inside `@n3rdw1z4rd/core`, or a new
  `@n3rdw1z4rd/procgen`) is the owner's decision, after phase 2.
- Pass `null` as `defineComponent`'s registry so params types don't join the global component
  registry.

### Determinism is the contract

Exported params are only worth something if a game gets the same output from them.

- Each `generate()` makes its own `new Rng(seed)` and derives noise from it
  (`createNoise3D(() => r.nextFloat())`). Never the shared `rng`, and not `seededNoise2D/3D` from
  `src/common/noise.ts`, which read it.
- Core functions that read the shared `rng` (`GenerateRooms`, `GenerateDoors`; `AsteroidMesh` takes
  a noise function, so it's fine) are wrapped: set `rng.seed = seed` right before, call
  synchronously. Note in the PR that core should take an `Rng` parameter instead.
- Watch `Rng.range(min, max)`: it returns **integers**. Use `min + r.nextFloat() * (max - min)` for floats.
- Add a determinism test per generator: generate twice with the same params and seed, compare a
  hash of the output; a different seed must differ. **Default:** add vitest for this.

### Export format

```json
{
  "format": "proc-gen",
  "formatVersion": 1,
  "generator": "planet",
  "generatorVersion": 1,
  "seed": 42,
  "params": { "radius": 4, "octaves": 4 }
}
```

`params` comes from `componentToJson`; import validates it against the schema with
`applyFieldValue`, warns about unknown or out-of-range fields and about a different
`generatorVersion`, and fills anything missing from the defaults. Baked exports (glTF through
three's `GLTFExporter`, PNG, JSON) sit alongside, per generator.

### The workbench shell

- **Layout:** `DockHost` (smoke-ui-components) with the preview in the center and docks for the
  generator list, params and export. Layout kept under a `proc-gen.layout` key.
- **Params panel built from the schema** (`SchemaPanel`): `number` → `Slider` (or `NumberField` when
  there's no `max`), `boolean` → `Toggle`, `enum` → `Choices`, `vec3` → `Vec3Group`,
  `color` → a color input; `label`, `step`, `hidden`, `readonly` and `showIf` honoured (`showIf`
  through `visibleWhen`). No hand-written panels per generator.
- **Seed:** `SeedField`, plus previous/next seed buttons and a lock so "randomize params" keeps it.
- **Regeneration:** debounced on changes (about 100 ms); slow generators (erosion, creatures) run in
  a Web Worker later. Keep the main thread at 60 fps while dragging sliders.
- **State in the URL hash** (`#planet?seed=42&octaves=4...`): reloading, or opening a shared link,
  reproduces the view. **Presets** saved to `localStorage`, per generator.
- **Export / import:** download the JSON above; import from a file or by dropping it on the page.
- **Performance overlay:** `createPerfOverlay` from `src/common/scene.tsx`; show generation time too.

## Phases

### Phase 1: shell + planets

Planets first because `buffer-geometry` already is one: it proves the loop (schema → panel → seed →
preview → export → import) with the least new generation work.

Params, as a start: `radius`, `resolution` (cube-sphere segments), `octaves`, `persistence`, `scale`,
`amplitude`, `seaLevel`, a color ramp by height (and maybe latitude for ice caps), `atmosphere`
(toggle, color, thickness), `craters` (count, size). Preview: the planet lit by a directional "sun",
with `CreateStarfield` behind it. Baked export: glTF.

Done when: the shell works as described; planets generate, preview and export; an exported file
imports back to the identical planet; the URL reproduces the view; the determinism test passes;
`buffer-geometry` is removed (it's superseded).

### Phase 2: dungeons

A different kind of output (a 2D grid) through the same shell. Wrap core's `GenerateRooms`,
`GenerateDoors` and `GenerateWalls`. Params: level `size`, room `minSize`/`maxSize`/`padding`,
`maxIterations`, `extraPaths`, `extraPathDensity`, door `chanceExists`, walls on or off. Preview:
2D top-down (a canvas) by default, with a 3D voxel view reusing the `voxels` demo's texture-atlas
mesh. Baked export: tile-grid JSON (`width`, `height`, `tiles`, `rooms`, `doors`, `paths`).

Done when: as phase 1, plus the voxels demo retired into this generator. Then stop: the owner decides
where generators live before more are built.

### Later phases, briefly

- **Terrain:** heightmap from fbm with domain warping; hydraulic and thermal erosion (in a worker);
  biomes from height and moisture. Export a 16-bit heightmap PNG or raw float data, plus glTF.
  Retires `terrain-fun`.
- **Asteroid fields:** distribution (Poisson disk, ring, belt with gaps), size curve, `AsteroidMesh`
  variants drawn with instancing. Export positions/rotations/scales JSON plus the variant meshes.
  The Poisson sampler is below.
- **Props:** boulders (`AsteroidMesh` is most of one), trees (space colonization or L-systems),
  bushes. Export glTF.
- **Creatures:** the open-ended one. Start with voxel or part-based assembly (the owner's voxel games
  could use voxel output directly); rigging much later.

The `shaders` demo (WebGL2, no three.js) can become the planet's atmosphere, or be deleted.

## Appendix: Poisson disk sampler from the old core

The old core lives in `_core/`, which git ignores, so this is the only copy a session without the
owner's laptop can see. Port it to a passed-in `Rng`, and note that it relied on `rng.range`, which
returns integers: the angle and distance need float ranges.

```ts
import { rng } from './rng';

interface Vec2 {
    x: number;
    y: number;
}

export function PoissonDiskSampler(
    width: number,
    height: number,
    minDist: number,
    maxPoints: number = 30,
): Vec2[] {
    const k = maxPoints;
    const cellSize = minDist / Math.SQRT2;
    const gridWidth = Math.ceil(width / cellSize);
    const gridHeight = Math.ceil(height / cellSize);
    const grid: (Vec2 | null)[][] = Array.from({ length: gridWidth }, () =>
        Array(gridHeight).fill(null)
    );

    const samples: Vec2[] = [];
    const active: Vec2[] = [];

    function gridIndex(p: Vec2) {
        return {
            i: Math.floor(p.x / cellSize),
            j: Math.floor(p.y / cellSize)
        };
    }

    function isFarEnough(p: Vec2): boolean {
        const { i, j } = gridIndex(p);
        for (let x = i - 2; x <= i + 2; x++) {
            for (let y = j - 2; y <= j + 2; y++) {
                if (x < 0 || y < 0 || x >= gridWidth || y >= gridHeight) continue;
                const neighbor = grid[x][y];
                if (!neighbor) continue;
                const dx = neighbor.x - p.x;
                const dy = neighbor.y - p.y;
                if (dx * dx + dy * dy < minDist * minDist) {
                    return false;
                }
            }
        }
        return true;
    }

    const initial: Vec2 = {
        x: rng.range(0, width),
        y: rng.range(0, height)
    };
    const { i: i0, j: j0 } = gridIndex(initial);
    grid[i0][j0] = initial;
    samples.push(initial);
    active.push(initial);

    while (active.length) {
        const index = Math.floor(rng.range(0, active.length));
        const point = active[index];

        let found = false;
        for (let n = 0; n < k; n++) {
            const angle = rng.range(0, Math.PI * 2);
            const dist = rng.range(minDist, 2 * minDist);
            const newPoint: Vec2 = {
                x: point.x + Math.cos(angle) * dist,
                y: point.y + Math.sin(angle) * dist
            };

            if (
                newPoint.x >= 0 &&
                newPoint.y >= 0 &&
                newPoint.x < width &&
                newPoint.y < height &&
                isFarEnough(newPoint)
            ) {
                const { i, j } = gridIndex(newPoint);
                grid[i][j] = newPoint;
                samples.push(newPoint);
                active.push(newPoint);
                found = true;
                break;
            }
        }

        if (!found) {
            active.splice(index, 1);
        }
    }

    return samples;
}
```
