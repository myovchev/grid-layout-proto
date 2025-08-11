# Per-device CSS variables: next steps

This doc outlines how to apply the new per-device CSS variables to style the grid at different breakpoints without changing the active preview.

Context:
- Each non-default device can have its own saved layout state with the same set of CSS variables as default, but prefixed with the device name, e.g. `--tablet-rowspan`, `--tablet-colstart`, `--tablet-span`, and `--tablet-rows` on the container (and per-item).
- The app now emits these variables when a device state exists and is not marked as auto layout.
- We do not yet switch CSS rules based on these variables; this document proposes how to wire them in.

Plan to apply variables in CSS:
1) Container-level rows
   - Read `--<device>-rows` to control grid rows when that device layout is active.
   - Example to apply tablet rows:
     .container { grid-template-rows: repeat(var(--grid-rows), minmax(var(--grid-row-min-height, 120px), auto)); }
     /* Later, when switching device to tablet in the UI (not preview), you can override: */
     .container[ data-device="tablet" ] { grid-template-rows: repeat(var(--tablet-rows, var(--grid-rows)), minmax(var(--grid-row-min-height, 120px), auto)); }

   - In practice we'll add a data attribute on the container like `data-device="tablet"` when that device is active (manual mode). The JS can already set it easily alongside grid visibility.

2) Per-item placement
   - For each `.item`, we can prefer prefixed vars when the matching device is active:
     .container[ data-device="tablet" ] .item {
       grid-column: var(--tablet-colstart, var(--colstart, auto)) / span var(--tablet-span, var(--span, 1));
       grid-row: var(--tablet-rowstart, var(--rowstart, auto)) / span var(--tablet-rowspan, var(--rowspan, 1));
     }

3) Keep preview independent
   - The current preview size switch remains separate. Do not bind `[data-device]` to preview widths. Preview widths still come from `.preview.<size>` classes and existing screen preview controls.

4) Unset behavior
   - If a device layout is marked as auto, its prefixed vars will not be present; the CSS should naturally fall back to default variables.

5) Minimal JS addition
   - When device changes in manual mode, set `container.dataset.device = activeDevice;` and remove it otherwise.
   - We already emit the prefixed variables on rebuild for the active device and container rows on documentElement; we can also mirror `--<device>-rows` on the container if preferred.

6) Optional media-query sugar
   - Later, you may augment with media queries for when the actual page reaches those breakpoints. This prototype keeps layout-selection independent from preview viewport.

Acceptance checklist for CSS work (to be implemented later):
- [ ] Container reads `--<device>-rows` when `data-device` matches.
- [ ] Items prefer `--<device>-*` variables under matching `data-device` scope.
- [ ] No effect when a device is auto or has no saved state (fallback to default vars).
- [ ] Preview controls keep functioning as before.
