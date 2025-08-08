# Dynamic CSS Grid Implementation Plan

## Overview
Transform the static 12-column CSS grid into a dynamic, user-controlled interface where users can add, resize, and remove grid cells interactively while maintaining grid constraints.

## Current State Analysis
- Static 12-column CSS grid with 12 pre-defined items
- Screen size preview functionality (desktop, tablet, mobile)
- Click interactions with visual feedback
- Column span utility classes (colspan-1 through colspan-12)
- Responsive breakpoints for tablet (2 columns) and mobile (1 column)

## Implementation Plan

### Phase 1: UI Controls Setup

#### 1.1 Create Control Panel Interface
- Add a new control section above the grid preview
- Include buttons for:
  - "Add Cell" button
  - "Clear All" button (for testing/reset)
- Add visual indicators for:
  - Current total columns used (e.g., "7/12 columns used")
  - Available columns remaining

#### 1.2 Update HTML Structure
- Remove all static `.item` divs from the container
- Keep the empty `.container` div for dynamic content
- Add the new control panel HTML elements
- Ensure proper accessibility (ARIA labels, keyboard navigation)

### Phase 2: Core Data Management

#### 2.1 Create Grid State Management
- Implement a JavaScript class or object to track:
  - Array of current grid items with their properties (id, colspan, position, order)
  - Total columns used
  - Next available ID counter
- Methods for:
  - Adding new items
  - Removing items
  - Moving items (preserving size)
  - Updating item properties
  - Validating grid constraints

#### 2.2 Grid Validation Logic
- Function to check if adding/resizing a cell would exceed 12 columns
- Logic to handle different screen sizes (12 columns for desktop, 2 for tablet, 1 for mobile)
- Auto-layout algorithm to determine where new cells should be placed

### Phase 3: Dynamic Cell Creation

#### 3.1 Add Cell Functionality
- Create `addGridItem()` function that:
  - Generates new DOM element with unique ID
  - Applies default styling and colspan (start with 1 column)
  - Inserts into the grid container
  - Updates the grid state
  - Validates column constraints

#### 3.2 Cell Content and Styling
- Generate unique labels/numbers for new cells
- Apply existing CSS classes and hover effects
- Ensure new cells inherit responsive behavior
- Add visual cues for cell boundaries

### Phase 4: Interactive Resizing ✅ COMPLETED

#### 4.1 Resize Handle Implementation ✅
- ✅ Add resize handles to each grid cell (right edge)
- ✅ Implement drag-to-resize functionality using mouse events
- ✅ Visual feedback during resize (ghost outline, column indicators)
- ✅ Snap-to-grid behavior aligned with 12-column system

#### 4.2 Resize Logic ✅
- ✅ Calculate new colspan based on mouse position
- ✅ Validate that resize doesn't exceed available space
- ✅ Handle edge cases (minimum 1 column, maximum available columns)
- ✅ Real-time preview of resize with visual feedback

#### 4.3 Alternative Resize UI (Fallback) ✅
- ✅ Dropdown or input field for precise column selection
- ✅ Plus/minus buttons for incremental resizing
- ✅ Keyboard shortcuts for power users

**Implementation Details:**
- Created `GridResizeHandler` for drag-to-resize functionality
- Created `GridItemResizeControls` for button-based resize interface
- Added comprehensive CSS styling for all resize elements
- Integrated with existing event bus architecture
- Full accessibility support with keyboard navigation and screen reader announcements
- Comprehensive error handling and validation
- Real-time visual feedback with ghost overlays and grid indicators

**Demo & Testing:**
- Added `phase4-demo.js` with automated testing functions
- Run `Phase4Demo.runAllTests()` in browser console for comprehensive testing
- Manual testing available through UI interactions

### Phase 5: Cell Movement and additional Resizing

#### 5.1 Cell Movement and additional Resizing Interface
- Add move handles to each cell (top center)
- Visual indicators for move zones/drop targets
- Drag-and-drop functionality to reorder cells
- Add left side resize handles for additional resizing options

#### 5.2 Movement and advanced resize Logic
- Resizing a cell now can nudge other cells to the left or right when there is space available.
- Cells can be resized with a left side handle as well now. The same rules apply as for the right side resizing - can happen only if there is enough space available.
- Reuse existing resize logic for right side resizing.
- The cells now can be positioned on any valid space (start column line). This is recorded in the grid state alongside the span value. All calculations are now performed based on the start value and span value per cell.
- The grid can have "empty" cells (grid lines not filled with a cell), but the total number of occupied columns should not exceed the maximum configured columns.
- Cells can now be moved using drag-and-drop functionality.
- Cells have a move handle (top right, beside the close button) that allows users to drag the cell to a new position.
- Preserve cell colspan during movement
- When a cell is moved before/after another cell and there is no immediate space available, the grid will automatically reflow to accommodate the new position.
- Handle insertion between existing cells
- Update the grid state with new positions of all affected cells after movement
- Auto-reflow grid layout after movement
- Validate that movement and resizing doesn't break grid constraints

#### 5.3 Movement Visual Feedback
- Ghost/preview of cell during drag operation
- Highlight valid drop zones
- Show insertion indicators between cells
- Smooth animations for position changes
- Do not change existing ghosting related styles (grid lines, column indicators, opacity, etc.), build on top of existing styles

## Technical Considerations

### Performance
- Efficient DOM manipulation to avoid layout thrashing
- Debounce resize operations
- Virtual scrolling for large grids (if needed)

### Browser Compatibility
- Ensure drag/resize works across modern browsers
- Fallback UI for touch devices
- Progressive enhancement approach

### Code Organization
- Modular JavaScript architecture
- Separate concerns (UI, state management, validation)
- Event delegation for dynamic content
- Clean separation between grid logic and responsive preview logic

### Testing Strategy
- Unit tests for grid state management
- Integration tests for UI interactions
- Cross-browser testing for drag/resize functionality
- Accessibility testing with screen readers

## Implementation Order
1. ✅ **Phase 1 (UI Controls)** - Completed: Control panel interface with add/clear buttons
2. ✅ **Phase 2 (Data Management)** - Completed: Grid state management and validation
3. ✅ **Phase 3 (Dynamic Creation)** - Completed: Add and remove cell functionality
4. ✅ **Phase 4 (Interactive Resizing)** - Completed: Drag-to-resize and button controls
5. ✅ **Phase 5 (Cell Movement and more resizing)** - Completed: Cell reordering with drag-and-drop
6. ✅ **Phase 6 (Support multiple Grid Rows)** - Pending: Cell reordering with drag-and-drop

This plan provides a solid foundation for creating an intuitive, dynamic grid system while maintaining the existing responsive preview functionality.


## 6. Support multiple Grid Rows

This section extends the plan to add true multi-row support while preserving existing column rules and horizontal behaviors. It documents the data model, UI, CSS, algorithms, and migration plan needed to introduce rows as a first-class concept.

### Summary of current code implications (baseline)
- State is single-row: items use a column start property and `colspan`, no row concepts yet. For multi-row support we will standardize the column start field name to `colstart`. See `src/core/grid-state.js` and `grid-validator.js`.
- UI and CSS are column-focused: items set `--span` and `--colstart` and use `grid-column: var(--colstart, auto) / span var(--span, 1)`; `grid-template-rows` is commented out in `styles/components/grid.css`.
- Resizing supports right and left handles (lateral only) via `GridResizeHandler` and `DOMManager`; drag/drop moves items horizontally by start line only (`GridDragDropHandler`).
- Controls expose “Add Cell” and “Clear All” only (`GridControls`). No row actions in the event bus.
- Movement logic is centralized enough for X-axis with reflow/nudging but assumes a 1D lane of maxColumns.

These are compatible with introducing rows by generalizing the model to 2D while retaining X behaviors per-row.

### Goals and non-goals
- Goals
  - Support more than one grid row; rows are indexed starting at 1.
  - Keep column constraints unchanged (per configuration) and applied per row.
  - Allow creating new rows via a new “Add Row” control near “Add Cell”.
  - Add vertical resizing with top/bottom handles, reusing and extending the existing resize UI.
  - Adapt move and availability calculations to consider both X (columns) and Y (rows).
  - Introduce a centralized, efficient single source of truth for 2D placement, validation, and nudging.
- Non-goals
  - Do not change existing left/right resize semantics or column constraints.
  - Do not change the configured totalColumns or screen-size switch behavior, other than reflecting rows visually.

### Data model and state changes
- Item properties
  - Add `rowstart: number` (1-based)
  - Add `rowspan: number` (>= 1)
  - Keep existing `colspan` unchanged for columns, but replace "start" with "colstart".
  - Backward compatibility: items without `rowstart/rowspan` default to `{ rowstart: 1, rowspan: 1 }` during import/init.
- Grid dimensions
  - Track `totalRows: number` in state, starting at 1, and allow growing via “Add Row”.
  - Maintain per-row occupancy; columns remain `gridConfig.totalColumns` across all rows.
- Placement/validity
  - An item occupies a rectangle: columns `[colstart, colstart + colspan - 1]` and rows `[rowstart, rowstart + rowspan - 1]`.
  - No overlaps permitted in 2D. Bounds: `1 ≤ colstart`, `colstart + colspan - 1 ≤ maxColumns`, `1 ≤ rowstart`, `rowstart + rowspan - 1 ≤ totalRows`.
  - Provide helpers: `canPlaceAt(rowstart, rowspan, colstart, colspan, excludeId?)`, `getFreeGaps2D()`, and a row-aware interval/gap model per row.
- Row tracking
  - State should support adding rows (`addRow()` returns new row index) and optionally removing trailing empty rows (`trimTrailingEmptyRows()`).

### UI and interactions
- Controls
  - Add “Add Row” button next to “Add Cell”. Emits `USER_ADD_ROW`. Disabled when a soft cap (if any) is reached.
  - Grid status may show rows count (optional): “Rows: N”.
- Resize handles
  - Keep existing left/right (unchanged semantics) constrained within the current row.
  - Add top handle (only visible if `rowstart > 1`) and bottom handle (only visible if `rowstart + rowspan - 1 < totalRows`).
  - Vertical nudge behavior mirrors horizontal: expanding upward/downward nudges neighbors within overlapping columns across affected rows, subject to bounds.
- Movement
  - Dragging can target a different `rowstart` and `colstart` (X and Y). Visual feedback should snap to valid row/column lines.
  - When moving across rows, use centralized placement logic to compute final position and nudges for impacted items.

### CSS and DOM changes
- Container
  - Introduce `--grid-rows` on the container and set `grid-template-rows: repeat(var(--grid-rows), auto)` (or minmax for fixed heights).
  - Keep `grid-template-columns` behavior unchanged.
- Items
  - Add CSS variables on items: `--rowstart` and `--rowspan`.
  - Apply `grid-row: var(--rowstart, auto) / span var(--rowspan, 1)` alongside the existing `grid-column` rule that already uses `--colstart` and `--span`.
  - DOM updates (`DOMManager.updateGridItemElement`) should set `data-rowstart`, `data-rowspan`, and `data-colstart`, and update corresponding CSS variables (`--rowstart`, `--rowspan`, `--colstart`).
- Overlay
  - Extend overlay to show row guides similar to column indicators during vertical resize/move.

### Algorithms and validation (central source of truth)
- 2D occupancy model
  - Maintain a per-row ordered set of column intervals; an item spans multiple rows by adding identical intervals into each row it covers.
  - For validity and collision checks, intersect row-level intervals for all rows in an item’s vertical footprint.
- Placement search
  - First-fit within target row and subsequent rows for `rowspan` by intersecting per-row gaps; requires an intersection of gaps across consecutive rows of length ≥ `colspan`.
  - If moving across rows, attempt: absolute place → insert-with-reflow (nudge) → nearest valid snap (per policy).
- Nudging strategy
  - Horizontal (unchanged): nudge within the row using existing right/left cascades.
  - Vertical (new): when expanding/moving causes vertical overlaps, attempt to nudge items up/down within available space; if blocked by bounds, fall back to refusal or policy-based reflow.
  - Ensure termination and bounded complexity (avoid global shuffles on large grids).
- Performance
  - Keep operations near O(R log N + C) per interaction (R rows affected, N items per row, C constant factors). Use cached per-row interval lists.

### Events and contracts
- New events (emitted/handled via `EventBus`)
  - `USER_ADD_ROW`, `GRID_ROW_ADDED`
  - `USER_RESIZE_VERTICAL_START|MOVE|END` (optional if merged into existing resize events with a `axis: 'y'` payload)
  - `GRID_ITEM_RESIZED_VERTICAL`
  - `GRID_ITEM_MOVED_2D` (or reuse `GRID_ITEM_MOVED` with `{ rowstart, colstart }`)
- Existing events remain; left/right resize continues to emit current events unchanged.

### Accessibility
- Announce row additions/removals and vertical resize changes via the live region.
- Update ARIA labels on items to include row info (e.g., “Grid item 7, row 2, spans 3 columns by 2 rows”).
- Keyboard resizing and movement should provide vertical equivalents (e.g., arrow up/down to nudge rows when a move/resize handle is focused).

### Backward compatibility and migration
- Default `rowstart=1`, `rowspan=1` on legacy items/state.
- Import/export should include row props when present; omit or default otherwise.
- UI remains operational for single-row grids; vertical handles will be hidden appropriately.

### Testing plan
- Unit
  - State: `canPlaceAt` 2D, per-row gap intersection, addRow/trim, vertical resize (top/bottom) with and without nudging.
  - Migration: import legacy state without row props.
- Integration
  - Add Row → add/move/resize items across rows; ensure columns remain per config.
  - Vertical resize with neighbors above/below; verify nudging and bounds.
  - Horizontal behaviors unchanged within a row.
- E2E/manual
  - Drag across rows, snap/preview correctness; top/bottom handles visibility; accessibility announcements.

### Implementation steps (incremental)
1) Data model: add `rowstart/rowspan` (defaults), track `totalRows`, update import/export paths.
2) CSS/DOM: introduce `--grid-rows`, item `--rowstart/--rowspan`, `grid-row` rule, DOMManager updates.
3) Controls: add “Add Row” UI and events; display rows count in status (optional).
4) Validator/state: implement 2D `canPlaceAt`, per-row intervals, gap intersection, and row-aware bounds.
5) Vertical resizing: add top/bottom handles, axis-aware resize flow, and vertical nudging.
6) Movement: extend drag/drop to compute (rowstart, colstart); centralize 2D placement and reflow.
7) Polish: overlay row guides, keyboard support, a11y labels; telemetry/logging.
8) Tests: add coverage per plan; verify backward compatibility.

### Constraints and invariants
- Columns per row are still defined by configuration and unchanged.
- Left/right resizing behavior is unchanged and remains constrained to the current row unless explicitly moved vertically.
- Rows are 1-indexed; `rowstart >= 1` always.

### Requirements coverage
- Support more than one grid row: planned via `totalRows`, `rowstart/rowspan`, container `--grid-rows` (Done: design)
- Column requirements unchanged: per-row `totalColumns` remains from configuration (Done: design)
- “Add Row” UI control: new button near “Add Cell”, emits `USER_ADD_ROW` (Done: design)
- Track rows from 1: state `totalRows` and rowstart indexing (Done: design)
- Item `rowspan` and `rowstart`: added to state model (Done: design)
- CSS `--rowspan` and `--rowstart`: item CSS vars and `grid-row` rule (Done: design)
- Compute X and Y availability: 2D `canPlaceAt`, per-row intervals/gaps (Done: design)
- Left/right resize untouched: explicitly preserved (Done: design)
- New top/bottom resize handles: introduced; reuse extended UI (Done: design)
- Nudge up/down logic: mirrored from horizontal (Done: design)
- Centralized move/validation/nudging: 2D single source of truth (Done: design)
- Rewrite move logic for efficiency at scale: planned with per-row intervals and gap intersection (Done: design)

notes and next steps
Handle visibility refresh: when total rows or item row props change, we can re-evaluate top/bottom handle visibility (low-risk enhancement).
Keyboard vertical movement/resizing: still a follow-up item.
Optional: use validator.previewMove2D inside drag for row-aware validity badges; current commit path already validates at state level.
Row height heuristic uses current item’s height; if rows become variable, consider a more robust track measurement.
