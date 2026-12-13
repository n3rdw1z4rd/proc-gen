# src/ui

Controls proc-gen needs that `@n3rdw1z4rd/smoke-ui-components` doesn't have yet, each the best
version found across the apps that use smoke-ui. They live here until they move into the package;
see `docs/CONSOLIDATION.md` in smoke-ui-components for the full list of candidates.

They already follow the package's conventions, so moving one is mostly changing its imports
(`@n3rdw1z4rd/smoke-ui-components` → `../tokens` and `./Row`):

- props take `Signal`s;
- every color, spacing, radius and font is a theme token, no CSS classes;
- they build on the package's `Row`, so they line up with its `Slider` and `Checkbox`.

| Component | Taken from | Instead of, in the package |
|---|---|---|
| `Slider` | protolife (`format`) | `Slider`, which shows the raw value only |
| `Choices` | voxel-slasher's radio pattern, homepage's options array; also voxel-crawler, voxel-editor | (none) |
| `Toggle` | protolife `Toggle`, voxel-crawler `OnOff`; a switch | `Checkbox`, a plain checkbox |
| `Button` | protolife (`primary`), plus a reactive `disabled` | (none) |
| `NumberField` | apparatus (also ng, particles) | (none); works with `scrubNumbers` |
| `SeedField` | apparatus `SeedInput`, taking a Signal instead of its store, plus a random-seed button | (none) |
| `Section` | protolife, made collapsible | (none); goes inside `Panel` |
| `Stat` | protolife, with crumbledeep's `color` | (none) |
| `visibleWhen` | protolife; voxel-editor and apparatus inline the same thing | (none) |

When one of these moves into the package, delete it here and import it from there.
