# Phase 5 Implementation Guide — Cell Movement and Advanced Resizing

Purpose: Execute Plan 5 using our current codebase without re-parsing it. This file contains concrete steps, exact touch points (files, symbols), event wiring, data shapes, algorithms, CSS hooks, and test flows.

Date: 2025-08-08


## 0) Scope and success criteria

What we’ll deliver in Phase 5:
- Drag-and-drop movement of grid cells via a move handle.
- Left-side resize handle (in addition to the existing right-side), with same rules and added “nudge” behavior of neighbors when space exists.
- State stores each item position as start line + span (colspan), permitting empty gaps.
- Auto-reflow to accommodate moves/insertions while preserving constraints and item spans.
- Visual feedback: drag ghost, valid drop zones, insertion indicators; reuse existing overlay styles without altering them.
- Accessibility and keyboard fallbacks.

Done when:
- You can move any item to a new start grid line; layout updates accordingly without overlaps.
- You can resize from left or right; neighbors nudge when space allows.
- Total occupied columns ≤ max columns at all times.
- Visual affordances and ARIA messages work.


## 1) Requirements extracted from Plan 5 (authoritative checklist)

1. Add move handles (top-right, next to close) and DnD to reorder cells.
2. Left-side resize handle; reuse right-side logic and constraints.
3. Resizing can nudge neighbors left/right when there’s room.
4. Items are positioned by start line + span; allow empty gaps between items.
5. Preserve item span during movement; insert before/after and reflow as needed.
6. Update state for all impacted items after move/resize (positions and spans if needed).
7. Validate moves/resizes to never break constraints; auto-reflow to a valid layout.
8. Visual feedback: drag ghost, valid drop zones, insertion indicators; keep existing ghost/overlay styles intact.


## 2) Current architecture anchors (summary)

- Entry: src/app.js → class GridPrototypeApp
- Event system: src/core/event-bus.js → EventBus, EVENTS
- State: src/core/grid-state.js → class GridState (items have id, internalId, colspan, order, position)
- Validation: src/core/grid-validator.js → class GridValidator
- Utils: src/core/grid-utils.js → GridUtils
- DOM: src/ui/dom-manager.js → class DOMManager (create/update/remove item elements)
- Resize (right edge): src/ui/resize-handler.js → class GridResizeHandler
- UI Components: src/components/* (grid-controls, screen-size-controls, grid-status, resize-controls)

Notes: Items currently lack a start line; order/position are list indices. DOM elements set CSS variable --span and use class .item; no explicit grid-column start assignment yet.


## 3) Data model changes (GridState) — add start line support and helpers

File: src/core/grid-state.js

Add fields and invariants:
- New property: start (number, 1..maxColumns). Keep existing colspan (span) for compatibility; we’ll refer to it as span in prose but store/use colspan in code.
- Invariant: For each item, interval [start, start+colspan-1] within [1, maxColumns]; items never overlap.
- Allow gaps between items.

Initialization/migration:
- On addItem(colspan): if no explicit start provided, place using first-fit gap (see helpers below). When migrating existing state (older items without start), compute sequentially: first item start=1, each next start=prev.start+prev.colspan; clamp to available.

New/updated methods (signatures):
- getIntervals(): Array<{ id, start, end, colspan, order }>, sorted by start.
- getFreeGaps(): Array<{ start, end, size }>, derived from intervals within [1,maxColumns].
- findFirstFit(span): number|null → first start that fits span; null if none.
- canPlaceAt(start, span, excludeId?): boolean (no overlaps and within bounds).
- placeItemAt(id, start): mutates item.start; validates; reorders order to reflect visual sequence (see ordering policy below).
- moveItemToStart(id, targetStart, mode = "absolute"|"insert-before"|"insert-after"): performs move with reflow if needed (see algorithms section).
- resizeRight(id, newSpan): existing semantics but now considers neighbors and can nudge.
- resizeLeft(id, newSpan): adjusts start and span together; can nudge neighbors left.
- getNeighborLeft(id): previous by start; getNeighborRight(id): next by start.
- getFreeSpaceLeftOf(id): number; getFreeSpaceRightOf(id): number — based on gaps.
- reflowStable(fromId?, strategy = "pack-right"|"preserve-gaps"): packs items to resolve overlaps post-move/resize while respecting constraints and minimal displacement; default strategy described below.

Ordering policy:
- order represents visual ordering left-to-right by start; after any change, recompute order by sorting intervals by start; ties resolved by previous order.
- position may mirror order; keep for backward compatibility.

Validation tie-ins:
- validateGridConstraints() now also ensures no interval overlap and all within bounds.


## 4) Event system additions (EVENTS)

File: src/core/event-bus.js

Add:
- USER_DRAG_START, USER_DRAG_MOVE, USER_DRAG_END (for movement)
- USER_RESIZE_LEFT_START, USER_RESIZE_LEFT_END (left-handle drag)
- GRID_ITEM_MOVED (payload: { itemId, oldStart, newStart })
- GRID_LAYOUT_CHANGED (payload: { reason: 'move'|'resize'|'reflow', changes: [...] })
- DRAG_PREVIEW_UPDATED (optional UI event for drop zone highlights)

Keep existing USER_RESIZE_* for right-handle. For left-handle we reuse same flow but with side: 'left' in payload (if preferred, we can pass side to existing events and avoid new constants).


## 5) DOM and UI affordances

File: src/ui/dom-manager.js

Element structure changes in createGridItemElement(item):
- Add left resize handle button: .item-resize-handle-left (aria-label "Resize left").
- Add move handle button: .item-move-handle (aria-label "Move item"). Place top-right, next to remove.
- Data attributes: data-start, keep data-colspan; maintain data-internal-id.
- Apply explicit placement style: element.style.gridColumn = `${item.start} / span ${item.colspan}`.

updateGridItemElement(itemId, properties):
- If properties.start provided, update data-start and gridColumn.
- If properties.colspan provided, update --span and gridColumn.

Drop zone/indicator helpers:
- showDropIndicators(validStarts: number[], currentStart: number, span: number)
- clearDropIndicators()
- createDragGhost(element) and updateDragGhostPosition(targetStart)

Event wiring (element-level):
- left handle mousedown → emit USER_RESIZE_LEFT_START with { itemId, element, startX }
- move handle mousedown → emit USER_DRAG_START with { itemId, element, startX }

Styling hooks (no CSS changes here, just class names we’ll use):
- .item-move-handle, .item-resize-handle-left
- .drag-ghost, .drop-indicator, .drop-zone--valid, .drop-zone--active


## 6) New UI module: Drag and Drop handler

New file: src/ui/drag-drop-handler.js (class GridDragDropHandler)

Constructor(eventBus, gridState, domManager)
- Subscribes to USER_DRAG_START; attaches document-level pointer/mouse listeners for move/end.
- Uses requestAnimationFrame for rendering while dragging.

State during drag:
- currentItem, currentElement, startX, dragGhost, validStarts, targetStart (line index), span (colspan)

Flow:
- onDragStart({ itemId, element, startX }):
  - currentItem = gridState.getItem(itemId)
  - validStarts = computeValidDropStarts(currentItem.colspan) using gridState.getFreeGaps() + allowance for reflow
  - domManager.createDragGhost(element); domManager.showDropIndicators(validStarts, currentItem.start, currentItem.colspan)
- onPointerMove(event):
  - targetStart = xToStart(event.clientX)
  - Clamp to [1, maxColumns - span + 1]
  - domManager.updateDragGhostPosition(targetStart)
  - eventBus.emit(DRAG_PREVIEW_UPDATED, { itemId, targetStart })
- onPointerUp(event):
  - Commit movement via app handler (emit USER_DRAG_END with { itemId, targetStart })
  - Cleanup ghost/indicators and listeners

Helpers:
- xToStart(clientX): map pointer to grid line using containerRect.width / maxColumns and left offset; adjust for current scroll.
- computeValidDropStarts(span):
  - Base: all starts where canPlaceAt(start, span, excludeId=item.id) is true.
  - If inserting among items (no gap large enough), allow targetStart equal to neighbor.start boundaries; app will reflow.

Accessibility:
- Keyboard support fallback: when move handle focused, arrow left/right to shift start by 1; Enter to commit, Esc to cancel.


## 7) Extend Resize Handler for left handle and “nudge”

File: src/ui/resize-handler.js (GridResizeHandler)

Enhancements:
- Recognize left-handle start (class .item-resize-handle-left or payload side: 'left').
- While dragging left:
  - Compute columnsChange = round(deltaX / columnWidth)
  - newStart = clamp(start - columnsChange, 1, item.start + item.colspan - 1)
  - newSpan = item.colspan + (item.start - newStart)
  - Constrain by free space on left; if collision with left neighbor, attempt nudge behaviors (see below).
- Keep existing right handle behavior unmodified for UI, but use the same validation helpers that consider neighbors.

Nudging algorithm (high-level):
- Attempt to expand target item.
- If expansion overlaps neighbor:
  - Check neighbor’s free space on its other side and try to shift neighbor outward (cascade if needed), respecting bounds and maintaining each neighbor’s span.
  - Stop when either a valid assignment is found or no space exists → cap the expansion.
- The same applies for right-handle expansion colliding with right neighbor.

Ghost/overlay:
- Reuse existing resize ghost and grid overlay; do not change styles, only behavior.

Commit:
- On mouseup/Enter: apply updateItem({ start, colspan }) and emit GRID_ITEM_UPDATED + GRID_LAYOUT_CHANGED.


## 8) Validation additions (GridValidator)

File: src/core/grid-validator.js

Add methods:
- validateMove(itemId, targetStart): { valid, adjustedStart, reason?, collisions?: [...]} — uses canPlaceAt with temporary removal of the item.
- validateResizeLeft(itemId, newSpan)
- validateResizeRight(itemId, newSpan)
- computeFreeSpaceLeft/Right(itemId): numbers based on neighbor starts and gaps.

Behavioral guidance:
- Movement is valid if after setting start=targetStart the intervals can be reflowed without overlap (see state.reflowStable). If pure placement fails but an insert reflow can resolve, report valid with adjustedStart = targetStart and reason='reflow-required'.


## 9) App integration (GridPrototypeApp)

File: src/app.js

Initialize module:
- this.modules.dragDropHandler = new GridDragDropHandler(this.eventBus, this.modules.gridState, this.modules.domManager)

Event wiring in setupBusinessLogicEvents():
- on USER_DRAG_END → this.handleMoveItem(data.itemId, data.targetStart)
- on GRID_LAYOUT_CHANGED or GRID_ITEM_MOVED → this.updateAllComponents()
- on USER_RESIZE_LEFT_START/MOVE/END if you choose to mirror right-resize events; otherwise the ResizeHandler will manage and emit USER_RESIZE_END with side, and we handle it in handleResizeItem by reading side and optionally start.

New methods:
- handleMoveItem(itemId, targetStart):
  - Validate via validator.validateMove
  - Perform state move: gridState.moveItemToStart(itemId, validatedStart, mode='insert' if required)
  - Update DOM: domManager.updateGridItemElement(itemId, { start })
  - Emit GRID_ITEM_MOVED + GRID_LAYOUT_CHANGED + GRID_STATE_CHANGED
  - Accessibility announce

Note: maintain existing handleResizeItem; extend it to accept optional newStart when left resize ends (from ResizeHandler) so both start and colspan update in one call.


## 10) Placement and reflow algorithms (detailed pseudocode)

Terminology:
- Interval I = [start, end] where end = start + span - 1
- Gaps G_i = [g.start, g.end] free segments, size = g.end - g.start + 1

Helpers (GridState):

getIntervals():
  itemsSorted = items.sorted by (start asc, then order asc)
  return itemsSorted.map(i => ({ id: i.id, start: i.start, end: i.start + i.colspan - 1, colspan: i.colspan, order: i.order }))

getFreeGaps():
  intervals = getIntervals()
  gaps = []
  prevEnd = 0
  for each interval in intervals:
    if (interval.start > prevEnd + 1) gaps.push({ start: prevEnd + 1, end: interval.start - 1, size: interval.start - prevEnd - 1 })
    prevEnd = interval.end
  if (prevEnd < maxColumns) gaps.push({ start: prevEnd + 1, end: maxColumns, size: maxColumns - prevEnd })
  return gaps

findFirstFit(span):
  for g in getFreeGaps(): if g.size >= span return g.start
  return null

canPlaceAt(start, span, excludeId):
  if (start < 1 or start + span - 1 > maxColumns) return false
  intervals = getIntervals() excluding excludeId
  for each I in intervals: if rangesOverlap([start, start+span-1], [I.start, I.end]) return false
  return true

moveItemToStart(id, targetStart, mode='absolute'):
  item = getItem(id)
  old = { start: item.start }
  if (canPlaceAt(targetStart, item.colspan, id)) {
    item.start = targetStart
    reorderByStart()
    return { moved: true, reflowed: false, old }
  }
  if (mode starts with 'insert') {
    // reflow-right strategy
    intervals = getIntervals() excluding id
    item.start = targetStart
    // Shift right any overlapping items minimally
    sort all items by start; for each pair of consecutive intervals ensure next.start >= prev.end + 1 by pushing next right, bounded by maxColumns
    if any item overflows beyond maxColumns → rollback and return { moved: false }
    reorderByStart(); return { moved: true, reflowed: true, old }
  }
  return { moved: false }

resizeLeft(id, newSpan):
  item = getItem(id)
  desiredStart = item.start + item.colspan - newSpan
  desiredStart = max(1, desiredStart)
  // nudge-left: move left neighbors left if overlap
  attempt place (desiredStart, newSpan) with cascade left shifts where possible within bounds; cap at feasible
  apply final { start, colspan: newSpan }

resizeRight(id, newSpan): similar with cascade to the right.

Reordering:
- reorderByStart(): sort items by start asc; set order=index and position=index


## 11) CSS hooks to add (no edits here, for later)

Targets (styles/components/*.css):
- .item-move-handle { cursor: grab; position: absolute; top: 6px; right: 28px; }
- .item-resize-handle-left { cursor: ew-resize; position: absolute; left: -6px; top: 0; bottom: 0; width: 10px; }
- .drag-ghost { pointer-events: none; opacity: 0.6; border: 2px dashed var(--primary-color); position: absolute; }
- .drop-indicator { position: absolute; width: 2px; background: var(--primary-color); opacity: .5; }
- .drop-zone--valid { background: rgba(76, 175, 80, .12); }
- .drop-zone--active { background: rgba(76, 175, 80, .2); }

We will not alter existing overlay/ghost (resize) styles; these are additive.


## 12) File-by-file change list (surgical edits)

- src/core/grid-state.js
  - Add start property to items; on addItem compute default start via findFirstFit.
  - Add methods: getIntervals, getFreeGaps, findFirstFit, canPlaceAt, moveItemToStart, resizeLeft, getNeighborLeft/Right, getFreeSpaceLeft/Right, reflowStable, reorderByStart.
  - Update reorderItems to be reorderByStart using start.
  - Update validateGridConstraints to check overlaps.

- src/core/grid-validator.js
  - Add validateMove, validateResizeLeft/Right, computeFreeSpaceLeft/Right.

- src/core/event-bus.js
  - Add new EVENTS constants listed in section 4.

- src/ui/dom-manager.js
  - createGridItemElement: add .item-resize-handle-left and .item-move-handle; set data-start; set gridColumn.
  - updateGridItemElement: handle start updates (gridColumn and data-start); add helpers show/clearDropIndicators and drag ghost helpers.

- src/ui/resize-handler.js
  - Support left-handle drag (side = 'left') with calculations using start and span; implement nudge algorithm hooks using GridState helpers; emit USER_RESIZE_END with newStart and newColspan.

- src/ui/drag-drop-handler.js (new)
  - Implement DnD flow from section 6.

- src/app.js
  - Initialize GridDragDropHandler.
  - Add handleMoveItem and wire USER_DRAG_END.
  - Extend handleResizeItem to accept optional newStart for left resizes.

- styles/components/grid.css (and/or controls.css)
  - Add the CSS hooks from section 11 (later pass).


## 13) Concrete DOM markup deltas (for reference)

Within each .item element:
- Existing children: .item-content, .item-remove-btn, .item-resize-handle
- Add:
  - <button class="item-resize-handle-left" aria-label="Resize left"></button>
  - <button class="item-move-handle" aria-label="Move item" title="Move">⋮⋮</button>
- Attributes:
  - data-start="<number>"
  - style="grid-column: <start> / span <colspan>" (in addition to --span)


## 14) Event map (end-to-end)

Movement:
- mousedown on .item-move-handle → emit USER_DRAG_START { itemId, element, startX }
- pointermove → DragDropHandler computes targetStart → optional DRAG_PREVIEW_UPDATED
- pointerup → emit USER_DRAG_END { itemId, targetStart }
- app.handleMoveItem → validator.validateMove → gridState.moveItemToStart → domManager.updateGridItemElement → emit GRID_ITEM_MOVED + GRID_LAYOUT_CHANGED + GRID_STATE_CHANGED

Left resize:
- mousedown on .item-resize-handle-left → emit USER_RESIZE_LEFT_START { itemId, element, startX }
- mousemove → ResizeHandler updates ghost using newStart+newSpan (with nudge eval)
- mouseup → emit USER_RESIZE_END { itemId, newColspan, newStart, side: 'left' }
- app.handleResizeItem → gridState.updateItem({ start?, colspan }) → domManager.updateGridItemElement → emit GRID_ITEM_UPDATED + GRID_LAYOUT_CHANGED + GRID_STATE_CHANGED

Right resize: unchanged (but will leverage start-aware logic).


## 15) Edge cases to handle

- Drag targetStart < 1 or beyond maxColumns - span + 1 → clamp.
- Dragging to a start that requires reflow and overflow occurs at right edge → reject and snap to nearest valid start.
- Left-resize when item.start is already 1 → cannot expand further left.
- Resize attempting to shrink below 1 column → clamp to 1.
- Grid empty or single item: all operations degrade gracefully.
- Rapid pointer movements: throttle rendering via rAF; avoid layout thrash.
- Screen size changes: DOMManager.updateGridColumns still sets CSS var; placement uses 12-column logical grid regardless of preview columns.


## 16) Accessibility and keyboard

- Move handle focusable; arrow left/right adjusts start by ±1 while focused; Enter commits; Esc cancels.
- Announce moves/resizes: “Grid item N moved to start line S”, “resized from X to Y columns; start line now Z”.
- Live region already exists via DOMManager.updateStatusAria.


## 17) Minimal API contracts (inputs/outputs)

- GridState.moveItemToStart(id, targetStart, mode?) → { moved, reflowed, old }
- GridState.resizeLeft(id, newSpan) → { applied: boolean, finalStart, finalSpan }
- GridValidator.validateMove(itemId, targetStart) → { valid, adjustedStart, reason? }
- DOMManager.updateGridItemElement(itemId, { start?, colspan? }) → void
- DragDropHandler: emits USER_DRAG_END with resolved targetStart
- ResizeHandler (left): emits USER_RESIZE_END with { newStart, newColspan, side: 'left' }

Error modes: return applied=false/moved=false; app shows feedback via Feedback module.


## 18) Testing plan (fast manual + debug helpers)

Manual flows:
- Add 3–5 cells; move middle across others; observe reflow and spans preserved.
- Left-resize into neighbor; neighbor nudges; if edge reached, cap.
- Move to create gaps; refresh; ensure state export preserves start/colspan.

Debug console helpers (extend window.debugGrid in app.setupDebugHelper):
- move(id, start): this.modules.gridState.moveItemToStart(id, start); this.modules.domManager.updateGridItemElement(id, { start })
- gaps(): this.modules.gridState.getFreeGaps()
- intervals(): this.modules.gridState.getIntervals()

Optional demo script: docs/phase5-demo.md (not required now).


## 19) Rollout order (incremental, safe)

1) Core: GridState start support + helper methods (no UI yet). Ensure addItem assigns start and exportState includes start.
2) DOM: apply gridColumn by start/span; verify static layout still correct.
3) Validator: add validateMove + free space helpers.
4) DragDropHandler: basic drag with snap to valid gaps only (no insert reflow yet).
5) App handler for USER_DRAG_END.
6) Left resize in ResizeHandler using free-space only (no nudge yet).
7) Reflow/nudge algorithms for move/resize; emit GRID_LAYOUT_CHANGED.
8) Visual feedback: indicators, ghost, keyboard.
9) Polish: accessibility announcements, status updates.

At each step, ensure GRID_STATE_CHANGED updates GridStatus and button states.


## 20) Out of scope (defer)

- Multi-row support and vertical packing.
- Touch-specific gestures beyond pointer events (fallback: tap handles still clickable).
- Virtual scrolling/perf optimizations for >50 items (add later if needed).


## 21) Quick references (file symbols you’ll touch)

- app.js: GridPrototypeApp.initializeUI, setupBusinessLogicEvents, handleResizeItem, handleMoveItem(new), setupDebugHelper
- core/event-bus.js: EVENTS (add new constants)
- core/grid-state.js: class GridState (+start, helpers, reflow)
- core/grid-validator.js: class GridValidator (+validateMove/resize left/right)
- core/grid-utils.js: no mandatory changes
- ui/dom-manager.js: createGridItemElement, updateGridItemElement (+handles, gridColumn, drop helpers)
- ui/resize-handler.js: GridResizeHandler (+left handle, nudge)
- ui/drag-drop-handler.js: new class GridDragDropHandler
- components/*: no functional changes; GridStatus reacts via existing events


---
This document is sufficient to implement Phase 5 without re-reading the codebase. Search only these sections during implementation to map tasks to files and methods.


Next steps:

Implement full nudge cascade on resize (left and right) to shift neighbors when space exists; integrate with GRID_LAYOUT_CHANGED for smooth updates.
Enhance drag ghost positioning and drop indicators (compute/paint lines for valid starts; snap preview).
Keyboard-accessible move (arrow keys on move handle) and more explicit ARIA announcements.
Consider keeping logical 12-column grid for preview (don’t switch to 2/1 columns) to better align with start-line placement; current tablet/mobile preview reduces columns which may constrain placement.
