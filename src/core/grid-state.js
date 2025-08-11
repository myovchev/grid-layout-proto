/**
 * Grid State Management Module
 *
 * Manages the state of grid items including adding, removing, updating, and validating
 * @module GridState
 */

import { gridConfig } from "../config/grid-config.js";
import { CONSTANTS } from "../config/constants.js";

/**
 * Enhanced Grid State Management Class
 */
export class GridState {
  constructor() {
    this.items = [];
    this.nextInternalId = 1; // Internal counter for debugging
    this.currentScreenSize = "desktop";
  // Phase 6: multi-row support
  this.totalRows = 1;
  // Device layout states (per breakpoint) independent of preview
  // Structure: {
  //   [deviceName]: { auto: boolean, state: { items, nextInternalId, totalRows, config? } }
  // }
  this.deviceStates = {}; // store only non-default devices
  this.activeDevice = "desktop"; // current device layout selection
    // Keep a baseline copy of the default (desktop) state to restore when switching back
    this.defaultBaseState = {
      items: [],
      nextInternalId: 1,
      totalRows: 1,
      config: { totalColumns: gridConfig.totalColumns },
    };
  }

  /**
   * Get maximum columns from configuration
   * @returns {number} Maximum number of columns
   */
  get maxColumns() {
    return gridConfig.totalColumns;
  }

  /**
   * Calculate total columns currently used
   * @returns {number} Number of columns in use
   */
  get usedColumns() {
    // Max used columns across all rows (how full the busiest row is)
    let maxUsed = 0;
    for (let r = 1; r <= (this.totalRows || 1); r++) {
      const intervals = this.getIntervals(undefined, r);
      const rowUsed = intervals.reduce((sum, it) => sum + it.colspan, 0);
      if (rowUsed > maxUsed) maxUsed = rowUsed;
    }
    return Math.min(this.maxColumns, maxUsed);
  }

  /**
   * Calculate remaining available columns
   * @returns {number} Number of available columns
   */
  get remainingColumns() {
    return Math.max(0, this.maxColumns - this.usedColumns);
  }

  /**
   * Get total number of items
   * @returns {number} Total item count
   */
  get totalItems() {
    return this.items.length;
  }

  /**
   * Add a new item to the grid
   * @param {number} colspan - Number of columns the item should span
   * @returns {Object} The created item
   * @throws {Error} If item cannot be added
   */
  addItem(colspan = CONSTANTS.DEFAULT_COLSPAN) {
    if (!this.canAddItem(colspan)) {
      throw new Error(
        `Cannot add item with colspan ${colspan}: insufficient space`
      );
    }

    const newItem = {
      id: gridConfig.generateId(), // Use random generated ID
      internalId: this.nextInternalId++, // Keep internal counter for debugging
      colspan: colspan,
      // New start property; set after computing placement
      start: undefined,
      // Phase 6 row properties
      rowstart: 1,
      rowspan: 1,
      order: this.items.length,
      position: this.items.length, // Auto-calculated position (legacy)
      created: Date.now(),
    };

    // Compute first-fit per row starting from first row (top-down)
    let placed = false;
    for (let r = 1; r <= this.totalRows; r++) {
      const start = this.findFirstFit(colspan, r);
      if (start != null && this.canPlaceAt(start, colspan, undefined, r, 1)) {
        newItem.rowstart = r;
        newItem.rowspan = 1;
        newItem.start = start;
        placed = true;
        break;
      }
    }
    if (!placed) {
      // Fallback: append to last row after last end (only if space remains in that row)
      const r = this.totalRows;
      const lastEnd = this.getIntervals(undefined, r).reduce((e, i) => Math.max(e, i.end), 0);
      const candidateStart = Math.max(1, lastEnd + 1);
      const withinBounds = candidateStart + colspan - 1 <= this.maxColumns;
      if (withinBounds && this.canPlaceAt(candidateStart, colspan, undefined, r, 1)) {
        newItem.rowstart = r;
        newItem.rowspan = 1;
        newItem.start = candidateStart;
        placed = true;
      }
      if (!placed) {
        // As a last attempt, try all rows again (defensive) before failing
        for (let rr = 1; rr <= this.totalRows; rr++) {
          const s = this.findFirstFit(colspan, rr);
          if (s != null && this.canPlaceAt(s, colspan, undefined, rr, 1)) {
            newItem.rowstart = rr;
            newItem.start = s;
            placed = true;
            break;
          }
        }
        if (!placed) {
          throw new Error("No valid placement found for new item");
        }
      }
    }

  this.items.push(newItem);
    this.reorderByStart();
    console.log(`Added item to state:`, newItem);
    return newItem;
  }

  /**
   * Remove an item from the grid
   * @param {string} id - ID of the item to remove
   * @returns {Object} The removed item
   * @throws {Error} If item is not found
   */
  removeItem(id) {
    const index = this.items.findIndex((item) => item.id === id);
    if (index === -1) {
      throw new Error(`Item with id ${id} not found`);
    }

    const removedItem = this.items.splice(index, 1)[0];
    this.reorderItems();
    console.log(`Removed item from state:`, removedItem);
    return removedItem;
  }

  /**
   * Update properties of an existing item
   * @param {string} id - ID of the item to update
   * @param {Object} properties - Properties to update
   * @returns {Object} The updated item
   * @throws {Error} If item is not found or update is invalid
   */
  updateItem(id, properties) {
    const item = this.getItem(id);
    if (!item) {
      throw new Error(`Item with id ${id} not found`);
    }

    // Validate colspan if it's being updated
    if (properties.colspan !== undefined) {
      const currentColspan = item.colspan;
      const newColspan = properties.colspan;
      const columnDifference = newColspan - currentColspan;

      if (columnDifference > 0 && columnDifference > this.remainingColumns) {
        throw new Error(
          `Cannot resize: would exceed maximum columns by ${
            columnDifference - this.remainingColumns
          }`
        );
      }

      if (newColspan < CONSTANTS.MIN_COLSPAN) {
        throw new Error(`Colspan must be at least ${CONSTANTS.MIN_COLSPAN}`);
      }

      if (newColspan > this.maxColumns) {
        throw new Error(`Colspan cannot exceed ${this.maxColumns}`);
      }
    }

    // If start is provided, validate placement with potential temporary update
    if (properties.start !== undefined) {
      const newStart = properties.start;
      const span = properties.colspan !== undefined ? properties.colspan : item.colspan;
      if (!this.canPlaceAt(newStart, span, id)) {
        throw new Error(`Invalid start placement at ${newStart}`);
      }
    }

    Object.assign(item, properties);
    // Maintain invariants
    if (item.start === undefined) {
      // Backfill if importing legacy state
      const lastEnd = this.getIntervals(id).reduce((e, i) => Math.max(e, i.end), 0);
      item.start = Math.max(1, lastEnd + 1);
    }
    this.reorderByStart();
    console.log(`Updated item in state:`, item);
    return item;
  }

  /**
   * Move an item to a new position
   * @param {string} id - ID of the item to move
   * @param {number} newPosition - New position index
   * @returns {Object} The moved item
   * @throws {Error} If item is not found
   */
  moveItem(id, newPosition) {
    const item = this.getItem(id);
    if (!item) {
      throw new Error(`Item with id ${id} not found`);
    }

    // Remove item from current position
    const currentIndex = this.items.findIndex((i) => i.id === id);
    this.items.splice(currentIndex, 1);

    // Insert at new position (clamp to valid range)
    const clampedPosition = Math.max(
      0,
      Math.min(newPosition, this.items.length)
    );
    this.items.splice(clampedPosition, 0, item);

    this.reorderItems();
    console.log(`Moved item ${id} to position ${clampedPosition}`);
    return item;
  }

  /**
   * Get an item by ID
   * @param {string} id - ID of the item to find
   * @returns {Object|undefined} The item or undefined if not found
   */
  getItem(id) {
    return this.items.find((item) => item.id === id);
  }

  /**
   * Clear all items from the grid
   * @returns {number} Number of items that were cleared
   */
  clearAll() {
    const clearedCount = this.items.length;
    this.items = [];
    this.nextInternalId = 1; // Reset internal counter
    console.log(`Cleared all ${clearedCount} items from state`);
    return clearedCount;
  }

  /**
   * Reorder items and update their position/order properties
   */
  reorderItems() {
    // Legacy: preserve existing behavior (by array order)
    this.items.forEach((item, index) => {
      item.order = index;
      item.position = index;
    });
  }

  /**
   * Reorder by start to reflect visual left-to-right sequence
   */
  reorderByStart() {
    // Stable sort primarily by rowstart, then start, then existing order
    this.items.sort((a, b) => {
      const ra = a.rowstart ?? 1;
      const rb = b.rowstart ?? 1;
      if (ra !== rb) return ra - rb;
      const sa = a.start ?? Number.MAX_SAFE_INTEGER;
      const sb = b.start ?? Number.MAX_SAFE_INTEGER;
      if (sa !== sb) return sa - sb;
      return (a.order ?? 0) - (b.order ?? 0);
    });
    // Reassign order/position sequentially
    this.items.forEach((item, index) => {
      item.order = index;
      item.position = index;
    });
  }

  /**
   * Check if an item with given colspan can be added
   * @param {number} colspan - Number of columns the item would span
   * @returns {boolean} True if item can be added
   */
  canAddItem(colspan = CONSTANTS.DEFAULT_COLSPAN) {
    // Basic bounds
    if (colspan < CONSTANTS.MIN_COLSPAN) return false;
    if (colspan > this.maxColumns) return false;
    // Row-aware capacity: if any row has a gap large enough, it's addable
    const rows = Math.max(1, this.totalRows || 1);
    for (let r = 1; r <= rows; r++) {
      const gaps = this.getFreeGaps(undefined, r);
      if (gaps.some((g) => g.size >= colspan)) return true;
    }
    return false;
  }

  /**
   * Validate current grid constraints
   * @returns {boolean} True if constraints are valid
   * @throws {Error} If constraints are violated
   */
  validateGridConstraints() {
    // Check each row independently for bounds/overlaps
    for (let r = 1; r <= this.totalRows; r++) {
      const intervals = this.getIntervals(undefined, r);
      for (const I of intervals) {
        if (I.start < 1 || I.end > this.maxColumns) {
          throw new Error(`Item ${I.id} out of bounds in row ${r}`);
        }
      }
      for (let i = 0; i < intervals.length - 1; i++) {
        const a = intervals[i];
        const b = intervals[i + 1];
        if (a.end >= b.start) {
          throw new Error(`Overlap between ${a.id} and ${b.id} in row ${r}`);
        }
      }
    }
    return true;
  }

  /**
   * Export current state for debugging/persistence
   * @returns {Object} Serialized state object
   */
  exportState() {
    return {
      items: JSON.parse(JSON.stringify(this.items)),
      nextInternalId: this.nextInternalId,
      maxColumns: this.maxColumns,
      currentScreenSize: this.currentScreenSize,
      usedColumns: this.usedColumns,
      remainingColumns: this.remainingColumns,
      totalItems: this.totalItems,
  totalRows: this.totalRows,
      timestamp: Date.now(),
      config: { ...gridConfig },
      activeDevice: this.activeDevice,
      deviceStates: JSON.parse(JSON.stringify(this.deviceStates || {})),
  defaultBaseState: JSON.parse(JSON.stringify(this.defaultBaseState || {})),
    };
  }

  /**
   * Import state from external source
   * @param {Object} state - State object to import
   */
  importState(state) {
    this.items = (state.items || []).map((it, idx) => ({ ...it }));
    this.nextInternalId = state.nextInternalId || 1;
    this.currentScreenSize = state.currentScreenSize || "desktop";
    this.totalRows = Math.max(1, state.totalRows || 1);
  this.activeDevice = state.activeDevice || this.activeDevice || "desktop";
  this.deviceStates = state.deviceStates ? { ...state.deviceStates } : (this.deviceStates || {});
  this.defaultBaseState = state.defaultBaseState ? { ...state.defaultBaseState } : this.defaultBaseState;
    // Update grid config if provided
    if (state.config && state.config.totalColumns) {
      gridConfig.totalColumns = state.config.totalColumns;
    }
    // Migrate legacy items without start
    let lastEnd = 0;
    for (const item of this.items) {
      if (item.start == null) {
        item.start = Math.min(this.maxColumns, lastEnd + 1);
      }
      // Migrate legacy row props to defaults
      if (item.rowstart == null) item.rowstart = 1;
      if (item.rowspan == null) item.rowspan = 1;
      lastEnd = Math.min(this.maxColumns, item.start + item.colspan - 1);
    }
    this.reorderByStart();
    this.validateGridConstraints();
    console.log("Imported grid state:", this.exportState());
  }

  // ---------- Device layout management ----------
  isDefaultDevice(device) {
    return (device || this.activeDevice) === "desktop"; // default stays desktop for now
  }

  setActiveDevice(device) {
    this.activeDevice = device;
  }

  setDeviceAuto(device, enabled) {
    if (this.isDefaultDevice(device)) return; // no auto for default
    if (!this.deviceStates[device]) this.deviceStates[device] = { auto: true, state: null };
    this.deviceStates[device].auto = !!enabled;
  }

  getDeviceAuto(device) {
  if (this.isDefaultDevice(device)) return false; // default has no auto control
  const entry = this.deviceStates[device];
  // Default to auto=true for non-default devices until explicitly turned off
  if (!entry || typeof entry.auto === "undefined") return true;
  return !!entry.auto;
  }

  saveCurrentToDevice(device) {
    if (this.isDefaultDevice(device)) return; // default is the live state already
    this.deviceStates[device] = this.deviceStates[device] || { auto: true, state: null };
    this.deviceStates[device].state = {
      items: JSON.parse(JSON.stringify(this.items)),
      nextInternalId: this.nextInternalId,
      totalRows: this.totalRows,
      config: { totalColumns: gridConfig.totalColumns },
    };
  }

  loadDeviceState(device, options = { fallbackToDefaultCopy: false }) {
    if (this.isDefaultDevice(device)) return; // no-op
    const entry = this.deviceStates[device];
    if (entry && entry.state && !entry.auto) {
      // Apply recorded state
      this.items = (entry.state.items || []).map((it) => ({ ...it }));
      this.nextInternalId = entry.state.nextInternalId || 1;
      this.totalRows = Math.max(1, entry.state.totalRows || 1);
      this.reorderByStart();
      return true;
    }
    if (options.fallbackToDefaultCopy) {
  // Copy from saved default base state
  this.cloneDefaultToDevice(device);
      return true;
    }
    return false;
  }

  hasDeviceState(device) {
    return !!this.deviceStates[device]?.state;
  }

  // ---- Default base state helpers ----
  saveDefaultBaseFromCurrent() {
    this.defaultBaseState = {
      items: JSON.parse(JSON.stringify(this.items)),
      nextInternalId: this.nextInternalId,
      totalRows: this.totalRows,
      config: { totalColumns: gridConfig.totalColumns },
    };
  }

  loadDefaultBaseToCurrent() {
    const d = this.defaultBaseState || { items: [], nextInternalId: 1, totalRows: 1 };
    this.items = (d.items || []).map((it) => ({ ...it }));
    this.nextInternalId = d.nextInternalId || 1;
    this.totalRows = Math.max(1, d.totalRows || 1);
    this.reorderByStart();
  }

  cloneDefaultToDevice(device) {
    if (this.isDefaultDevice(device)) return;
    this.deviceStates[device] = this.deviceStates[device] || { auto: true, state: null };
    const d = this.defaultBaseState || { items: [], nextInternalId: 1, totalRows: 1 };
    this.deviceStates[device].state = {
      items: JSON.parse(JSON.stringify(d.items || [])),
      nextInternalId: d.nextInternalId || 1,
      totalRows: Math.max(1, d.totalRows || 1),
      config: { totalColumns: gridConfig.totalColumns },
    };
  }

  // ---------- Phase 5 helpers: intervals, gaps, placement ----------

  /**
   * Get intervals sorted by start; optionally exclude an id
   */
  getIntervals(excludeId, row = 1) {
    // Only include items whose row footprint covers the given row
    const items = this.items
      .filter((i) => i.id !== excludeId)
      .filter((i) => {
        const rs = i.rowstart ?? 1;
        const re = rs + (i.rowspan ?? 1) - 1;
        return row >= rs && row <= re;
      })
      .map((i) => ({
        id: i.id,
        start: i.start ?? 1,
        end: (i.start ?? 1) + i.colspan - 1,
        colspan: i.colspan,
        order: i.order ?? 0,
      }))
      .sort((a, b) => (a.start === b.start ? a.order - b.order : a.start - b.start));
    return items;
  }

  /**
   * Compute free gaps within [1, maxColumns]
   */
  getFreeGaps(excludeId, row = 1) {
    const intervals = this.getIntervals(excludeId, row);
    const gaps = [];
    let prevEnd = 0;
    for (const I of intervals) {
      if (I.start > prevEnd + 1) {
        gaps.push({ start: prevEnd + 1, end: I.start - 1, size: I.start - prevEnd - 1 });
      }
      prevEnd = I.end;
    }
    if (prevEnd < this.maxColumns) {
      gaps.push({ start: prevEnd + 1, end: this.maxColumns, size: this.maxColumns - prevEnd });
    }
    return gaps;
  }

  /**
   * Find first gap large enough to fit span
   */
  findFirstFit(span, row = 1) {
    const gaps = this.getFreeGaps(undefined, row);
    const g = gaps.find((g) => g.size >= span);
    return g ? g.start : null;
  }

  /**
   * Check if an item can be placed at start with span; optionally exclude an existing id
   */
  canPlaceAt(start, span, excludeId, row = 1, rowspan = 1) {
    if (start < 1 || start + span - 1 > this.maxColumns) return false;
    if (row < 1 || row + rowspan - 1 > this.totalRows) return false;
    const s = start;
    const e = start + span - 1;
    // For each row in the footprint, ensure no overlaps
    for (let r = row; r <= row + rowspan - 1; r++) {
      const intervals = this.getIntervals(excludeId, r);
      for (const I of intervals) {
        if (Math.max(s, I.start) <= Math.min(e, I.end)) {
          return false;
        }
      }
    }
    return true;
  }

  /**
   * Move item to a target start; optionally reflow on overlaps.
   */
  moveItemToStart(id, targetStart, mode = "absolute") {
    const item = this.getItem(id);
    if (!item) throw new Error(`Item ${id} not found`);
    const oldStart = item.start;
    const span = item.colspan;
  const row = item.rowstart ?? 1;
    const originalStarts = new Map(this.items.map((it) => [it.id, it.start]));

  if (this.canPlaceAt(targetStart, span, id, row, item.rowspan ?? 1)) {
      item.start = targetStart;
      this.reorderByStart();
      const changes = [];
      if (originalStarts.get(item.id) !== item.start) {
        changes.push({ id: item.id, start: item.start, colspan: item.colspan, oldStart: oldStart });
      }
      return { moved: true, reflowed: false, old: { start: oldStart }, changes };
    }

    if (mode && mode.startsWith("insert")) {
      const movingLeft = targetStart < oldStart;
      // Helper to try right-cascade reflow at a given start (for moving right)
      const tryRightReflowAt = (startVal) => {
        // Multi-row aware right packing across all rows spanned by the moving item
        const rs = item.rowstart ?? 1;
        const re = rs + (item.rowspan ?? 1) - 1;
        const rows = [];
        for (let r = rs; r <= re; r++) rows.push(r);
        // Build a map of involved items (appear in any affected row)
        const involved = new Map(); // id -> { id, start, colspan }
        for (const r of rows) {
          for (const I of this.getIntervals(id, r)) {
            if (!involved.has(I.id)) involved.set(I.id, { id: I.id, start: I.start, colspan: I.colspan });
          }
        }
        // Insert candidate start for the moving item
        involved.set(id, { id, start: startVal, colspan: span });
        const getEnd = (obj) => obj.start + obj.colspan - 1;
        let changed = true;
        let iterations = 0;
        const maxIter = 10 * (involved.size + rows.length);
        while (changed && iterations++ < maxIter) {
          changed = false;
          // For each affected row, enforce non-overlap by right-shifting successive items
          for (const r of rows) {
            // Build current intervals view for this row from the involved map
            const rowIntervals = [];
            for (const v of involved.values()) {
              const ref = this.getItem(v.id);
              const rsI = ref.rowstart ?? 1;
              const reI = rsI + (ref.rowspan ?? 1) - 1;
              if (r >= rsI && r <= reI) {
                rowIntervals.push({ id: v.id, start: v.start, end: v.start + v.colspan - 1, colspan: v.colspan });
              }
            }
            rowIntervals.sort((a, b) => a.start - b.start);
            for (let i = 0; i < rowIntervals.length - 1; i++) {
              const a = rowIntervals[i];
              const b = rowIntervals[i + 1];
              if (a.end >= b.start) {
                const requiredStart = a.end + 1;
                if (b.start < requiredStart) {
                  const entry = involved.get(b.id);
                  entry.start = requiredStart;
                  changed = true;
                  // Reflect change in rowIntervals for subsequent comparisons in this row
                  b.start = requiredStart;
                  b.end = requiredStart + b.colspan - 1;
                }
              }
            }
          }
        }
        // Boundary check: any overflow past maxColumns?
        for (const v of involved.values()) {
          const end = getEnd(v);
          if (end > this.maxColumns) {
            return { ok: false };
          }
        }
        // Apply back to real items
        const changes = [];
        for (const [key, v] of involved.entries()) {
          if (key === id) {
            if (item.start !== v.start) item.start = v.start;
          } else {
            const it = this.getItem(key);
            if (it && it.start !== v.start) it.start = v.start;
          }
        }
        this.reorderByStart();
        for (const it of this.items) {
          const prev = originalStarts.get(it.id);
          if (prev !== undefined && prev !== it.start) {
            changes.push({ id: it.id, start: it.start, colspan: it.colspan, oldStart: prev });
          }
        }
        return { ok: true, changes };
      };

      // Helper to try left-cascade reflow at a given start (for moving left)
      const tryLeftReflowAt = (startVal) => {
        // Multi-row aware left packing across all rows spanned by the moving item
        const rs = item.rowstart ?? 1;
        const re = rs + (item.rowspan ?? 1) - 1;
        const rows = [];
        for (let r = rs; r <= re; r++) rows.push(r);
        const involved = new Map(); // id -> { id, start, colspan }
        for (const r of rows) {
          for (const I of this.getIntervals(id, r)) {
            if (!involved.has(I.id)) involved.set(I.id, { id: I.id, start: I.start, colspan: I.colspan });
          }
        }
        // Insert candidate at desired start
        involved.set(id, { id, start: startVal, colspan: span });

        // If candidate would overlap any right neighbor in any row, left-cascade cannot fix; abort
        for (const r of rows) {
          const rowIntervals = [];
          for (const v of involved.values()) {
            const ref = this.getItem(v.id);
            const rsI = ref.rowstart ?? 1;
            const reI = rsI + (ref.rowspan ?? 1) - 1;
            if (r >= rsI && r <= reI) rowIntervals.push({ id: v.id, start: v.start, end: v.start + v.colspan - 1, colspan: v.colspan });
          }
          rowIntervals.sort((a, b) => a.start - b.start);
          const cidx = rowIntervals.findIndex((x) => x.id === id);
          if (cidx >= 0 && cidx < rowIntervals.length - 1) {
            const right = rowIntervals[cidx + 1];
            const cand = rowIntervals[cidx];
            if (cand.end >= right.start) return { ok: false };
          }
        }

        let changed = true;
        let iterations = 0;
        const maxIter = 10 * (involved.size + rows.length);
        while (changed && iterations++ < maxIter) {
          changed = false;
          for (const r of rows) {
            const rowIntervals = [];
            for (const v of involved.values()) {
              const ref = this.getItem(v.id);
              const rsI = ref.rowstart ?? 1;
              const reI = rsI + (ref.rowspan ?? 1) - 1;
              if (r >= rsI && r <= reI) rowIntervals.push({ id: v.id, start: v.start, end: v.start + v.colspan - 1, colspan: v.colspan });
            }
            rowIntervals.sort((a, b) => a.start - b.start);
            const cidx = rowIntervals.findIndex((x) => x.id === id);
            // Shift left neighbors left to remove overlaps with current item chain
            for (let k = cidx - 1; k >= 0; k--) {
              const prev = rowIntervals[k];
              const next = rowIntervals[k + 1]; // neighbor to the right in this row
              if (prev.end >= next.start) {
                const newEnd = next.start - 1;
                const newStart = newEnd - prev.colspan + 1;
                if (newStart < 1) return { ok: false };
                // Update involved and row view
                const ent = involved.get(prev.id);
                ent.start = newStart;
                prev.start = newStart;
                prev.end = newEnd;
                changed = true;
              }
            }
          }
        }

        // Apply back to items
        const changes = [];
        for (const [key, v] of involved.entries()) {
          if (key === id) {
            if (item.start !== v.start) item.start = v.start;
          } else {
            const it = this.getItem(key);
            if (it && it.start !== v.start) it.start = v.start;
          }
        }
        this.reorderByStart();
        for (const it of this.items) {
          const prev = originalStarts.get(it.id);
          if (prev !== undefined && prev !== it.start) {
            changes.push({ id: it.id, start: it.start, colspan: it.colspan, oldStart: prev });
          }
        }
        return { ok: true, changes };
      };

      if (movingLeft) {
        // 1) Try left-cascade reflow at targetStart
        let attempt = tryLeftReflowAt(targetStart);
        if (attempt.ok) {
          return { moved: true, reflowed: true, old: { start: oldStart }, changes: attempt.changes };
        }
        // 2) Place just after the overlapped left neighbor (no reflow)
  const intervals = this.getIntervals(id, row);
        const leftOverlap = intervals
          .filter((I) => I.end >= targetStart && I.start <= targetStart)
          .sort((a, b) => a.end - b.end)[0];
        if (leftOverlap) {
          const anchorStart = leftOverlap.end + 1;
          if (this.canPlaceAt(anchorStart, span, id)) {
            item.start = anchorStart;
            this.reorderByStart();
            const changes = [];
            if (originalStarts.get(item.id) !== item.start) {
              changes.push({ id: item.id, start: item.start, colspan: item.colspan, oldStart: oldStart });
            }
            return { moved: true, reflowed: false, old: { start: oldStart }, changes };
          }
        }
        // 3) Snap to the nearest valid gap to the left
        const gaps = this.getFreeGaps(id)
          .filter((g) => g.end < targetStart && g.size >= span)
          .sort((a, b) => b.end - a.end);
        if (gaps.length) {
          const g = gaps[0];
          const snapStart = Math.max(g.start, g.end - span + 1);
          if (this.canPlaceAt(snapStart, span, id)) {
            item.start = snapStart;
            this.reorderByStart();
            const changes = [];
            if (originalStarts.get(item.id) !== item.start) {
              changes.push({ id: item.id, start: item.start, colspan: item.colspan, oldStart: oldStart });
            }
            return { moved: true, reflowed: false, old: { start: oldStart }, changes };
          }
        }
      } else {
        // Moving right: original right-cascade behavior
        // 1) Try right reflow at target
        let attempt = tryRightReflowAt(targetStart);
        if (attempt.ok) {
          return { moved: true, reflowed: true, old: { start: oldStart }, changes: attempt.changes };
        }
        // 2) Anchor after the left neighbor (ensures non-overlap), then try reflow again
  const intervals = this.getIntervals(id, row);
        const leftNeighbor = intervals.find((I) => I.end >= targetStart);
        if (leftNeighbor) {
          const anchorStart = Math.max(targetStart, leftNeighbor.end + 1);
          if (anchorStart !== targetStart) {
            attempt = tryRightReflowAt(anchorStart);
            if (attempt.ok) {
              return { moved: true, reflowed: true, old: { start: oldStart }, changes: attempt.changes };
            }
          }
        }
        // 3) Snap to next available gap to the right
        const gaps = this.getFreeGaps(id);
        const gap = gaps.find((g) => g.start >= targetStart && g.size >= span);
        if (gap) {
          item.start = gap.start;
          this.reorderByStart();
          const changes = [];
          if (originalStarts.get(item.id) !== item.start) {
            changes.push({ id: item.id, start: item.start, colspan: item.colspan, oldStart: oldStart });
          }
          return { moved: true, reflowed: false, old: { start: oldStart }, changes };
        }
      }
    }

    return { moved: false, reflowed: false, old: { start: oldStart } };
  }

  getNeighborLeft(id) {
    const intervals = this.getIntervals();
    const idx = intervals.findIndex((i) => i.id === id);
    return idx > 0 ? intervals[idx - 1] : null;
  }

  getNeighborRight(id) {
    const intervals = this.getIntervals();
    const idx = intervals.findIndex((i) => i.id === id);
    return idx >= 0 && idx < intervals.length - 1 ? intervals[idx + 1] : null;
  }

  getFreeSpaceLeftOf(id) {
    const me = this.getIntervals().find((i) => i.id === id);
    if (!me) return 0;
    const left = this.getNeighborLeft(id);
    const leftEdge = left ? left.end + 1 : 1;
    return Math.max(0, me.start - leftEdge);
  }

  getFreeSpaceRightOf(id) {
    const me = this.getIntervals().find((i) => i.id === id);
    if (!me) return 0;
    const right = this.getNeighborRight(id);
    const rightEdge = right ? right.start - 1 : this.maxColumns;
    return Math.max(0, rightEdge - me.end);
    }

  /**
   * Left resize: adjust start and colspan while respecting gaps only (no cascade yet)
   */
  resizeLeft(id, newSpan) {
    const item = this.getItem(id);
    if (!item) throw new Error(`Item ${id} not found`);
  newSpan = Math.max(CONSTANTS.MIN_COLSPAN, Math.min(newSpan, this.maxColumns));
    const currentSpan = item.colspan;

    // If shrinking, no cascade needed; just adjust start to keep right edge fixed
    if (newSpan <= currentSpan) {
      const desiredStart = item.start + currentSpan - newSpan; // keep right edge fixed
      const end = item.start + currentSpan - 1;
      const clampedStart = Math.max(1, Math.min(desiredStart, end));
      const finalSpan = currentSpan + (item.start - clampedStart);
      const old = { start: item.start, colspan: item.colspan };
      item.start = clampedStart;
      item.colspan = finalSpan;
      this.reorderByStart();
      return {
        applied: true,
        finalStart: item.start,
        finalSpan: item.colspan,
        changes: [
          { id: item.id, start: item.start, colspan: item.colspan, oldStart: old.start },
        ],
      };
    }

    // Expanding: attempt full left cascade
    const extraNeeded = newSpan - currentSpan;
    const capacity = this._computeLeftCascadeCapacity(id);
    const extraGranted = Math.min(extraNeeded, capacity);
    const finalSpan = currentSpan + extraGranted;

    // Simulate and apply cascade moves for left neighbors
    const simulation = this._applyLeftCascade(id, finalSpan);
    this.reorderByStart();
    return {
      applied: true,
      finalStart: simulation.me.start,
      finalSpan: finalSpan,
      changes: simulation.changes,
    };
  }

  /**
   * Right resize: adjust colspan with full right-side cascade (nudging neighbors right)
   */
  resizeRight(id, newSpan) {
    const item = this.getItem(id);
    if (!item) throw new Error(`Item ${id} not found`);
  newSpan = Math.max(CONSTANTS.MIN_COLSPAN, Math.min(newSpan, this.maxColumns));
    const currentSpan = item.colspan;

    // Shrinking: trivial
    if (newSpan <= currentSpan) {
      const old = { start: item.start, colspan: item.colspan };
      item.colspan = newSpan;
      this.reorderByStart();
      return {
        applied: true,
        finalStart: item.start,
        finalSpan: item.colspan,
        changes: [
          { id: item.id, start: item.start, colspan: item.colspan, oldStart: old.start },
        ],
      };
    }

  // Expanding: compute right cascade capacity (multi-row aware) and apply
  const extraNeeded = newSpan - currentSpan;
  const capacity = this._computeRightCascadeCapacity(id);
  const extraGranted = Math.min(extraNeeded, capacity);
  const finalSpan = currentSpan + extraGranted;

  const simulation = this._applyRightCascade(id, finalSpan);
    this.reorderByStart();
    return {
      applied: true,
      finalStart: item.start,
      finalSpan: finalSpan,
      changes: simulation.changes,
    };
  }

  // ---- Cascade helpers ----

  _computeRightCascadeCapacity(id) {
    // Multi-row aware capacity: minimum capacity across all rows spanned by the item
    const it = this.getItem(id);
    if (!it) return 0;
    const rs = it.rowstart ?? 1;
    const re = rs + (it.rowspan ?? 1) - 1;
    let minCapacity = Infinity;
    for (let r = rs; r <= re; r++) {
      const intervals = this.getIntervals(undefined, r);
      const idx = intervals.findIndex((i) => i.id === id);
      if (idx === -1) {
        // This row may not include the item (shouldn't happen); treat as full capacity
        minCapacity = Math.min(minCapacity, this.maxColumns);
        continue;
      }
      let prevEnd = intervals[idx].end;
      let capacity = 0;
      for (let j = idx + 1; j < intervals.length; j++) {
        const rr = intervals[j];
        const gap = Math.max(0, rr.start - prevEnd - 1);
        capacity += gap;
        prevEnd = rr.end;
      }
      capacity += Math.max(0, this.maxColumns - prevEnd);
      minCapacity = Math.min(minCapacity, capacity);
    }
    return Number.isFinite(minCapacity) ? minCapacity : 0;
  }

  _applyRightCascade(id, finalSpan) {
    // Multi-row aware right cascade: enforce non-overlap across all rows spanned by the item
    const item = this.getItem(id);
    const rs = item.rowstart ?? 1;
    const re = rs + (item.rowspan ?? 1) - 1;
    const rows = [];
    for (let r = rs; r <= re; r++) rows.push(r);
    const changes = [];
    const originalStarts = new Map(this.items.map((it) => [it.id, it.start]));

    // Seed a working map of starts with current layout
    const working = new Map(); // id -> { start, colspan }
    for (const it of this.items) working.set(it.id, { start: it.start, colspan: it.colspan });
    // Apply new span to the moving item, keeping its left edge fixed
    const meStart = working.get(id).start;
    working.set(id, { start: meStart, colspan: finalSpan });

    let changed = true;
    let iterations = 0;
    const maxIter = 10 * (this.items.length + rows.length);
    while (changed && iterations++ < maxIter) {
      changed = false;
      for (const r of rows) {
        // Build row intervals from working set for this row
        const rowIntervals = [];
        for (const it of this.items) {
          const rsI = it.rowstart ?? 1;
          const reI = rsI + (it.rowspan ?? 1) - 1;
          if (r >= rsI && r <= reI) {
            const w = working.get(it.id);
            rowIntervals.push({ id: it.id, start: w.start, end: w.start + w.colspan - 1, colspan: w.colspan });
          }
        }
        rowIntervals.sort((a, b) => a.start - b.start);
        for (let i = 0; i < rowIntervals.length - 1; i++) {
          const a = rowIntervals[i];
          const b = rowIntervals[i + 1];
          if (a.end >= b.start) {
            const requiredStart = a.end + 1;
            if (b.start < requiredStart) {
              const w = working.get(b.id);
              w.start = requiredStart;
              // Update in view for further comparisons
              b.start = requiredStart;
              b.end = requiredStart + b.colspan - 1;
              changed = true;
            }
          }
        }
      }
      // Boundaries: ensure no item exceeds maxColumns (stop early if impossible)
      for (const [key, w] of working.entries()) {
        const end = w.start + w.colspan - 1;
        if (end > this.maxColumns) return { me: { id, start: meStart, end: meStart + finalSpan - 1 }, changes: [] };
      }
    }

    // Apply working starts back to real items and collect changes
    for (const [key, w] of working.entries()) {
      const it = this.getItem(key);
      if (it.start !== w.start) {
        it.start = w.start;
        changes.push({ id: it.id, start: it.start, colspan: it.colspan, oldStart: originalStarts.get(it.id) });
      }
    }
    // Update my span finally
    if (item.colspan !== finalSpan) {
      item.colspan = finalSpan;
      changes.push({ id: item.id, start: item.start, colspan: item.colspan, oldStart: originalStarts.get(item.id) });
    }
    return { me: { id, start: item.start, end: item.start + item.colspan - 1 }, changes };
  }

  _computeLeftCascadeCapacity(id) {
    // Multi-row aware capacity: minimum left expansion across all rows spanned by the item
    const it = this.getItem(id);
    if (!it) return 0;
    const rs = it.rowstart ?? 1;
    const re = rs + (it.rowspan ?? 1) - 1;
    let minCapacity = Infinity;
    for (let r = rs; r <= re; r++) {
      const intervals = this.getIntervals(undefined, r);
      const idx = intervals.findIndex((i) => i.id === id);
      if (idx === -1) {
        minCapacity = Math.min(minCapacity, this.maxColumns);
        continue;
      }
      let nextStart = intervals[idx].start;
      let capacity = 0;
      for (let j = idx - 1; j >= 0; j--) {
        const l = intervals[j];
        const gap = Math.max(0, nextStart - l.end - 1);
        capacity += gap;
        nextStart = l.start;
      }
      capacity += Math.max(0, nextStart - 1);
      minCapacity = Math.min(minCapacity, capacity);
    }
    return Number.isFinite(minCapacity) ? minCapacity : 0;
  }

  _applyLeftCascade(id, finalSpan) {
    // Multi-row aware left cascade: keep right edge fixed, extend left, and shift left neighbors across rows
    const item = this.getItem(id);
    const rs = item.rowstart ?? 1;
    const re = rs + (item.rowspan ?? 1) - 1;
    const rows = [];
    for (let r = rs; r <= re; r++) rows.push(r);
    const changes = [];
    const originalStarts = new Map(this.items.map((it) => [it.id, it.start]));

    // Working map of starts and spans
    const working = new Map();
    for (const it of this.items) working.set(it.id, { start: it.start, colspan: it.colspan });
    // Compute me start from fixed end
    const meEnd = (working.get(id).start + working.get(id).colspan - 1);
    const meStart = meEnd - finalSpan + 1;
    if (meStart < 1) return { me: { id, start: 1, end: meEnd }, changes: [] };
    working.set(id, { start: meStart, colspan: finalSpan });

    let changed = true;
    let iterations = 0;
    const maxIter = 10 * (this.items.length + rows.length);
    while (changed && iterations++ < maxIter) {
      changed = false;
      for (const r of rows) {
        const rowIntervals = [];
        for (const it of this.items) {
          const rsI = it.rowstart ?? 1;
          const reI = rsI + (it.rowspan ?? 1) - 1;
          if (r >= rsI && r <= reI) {
            const w = working.get(it.id);
            rowIntervals.push({ id: it.id, start: w.start, end: w.start + w.colspan - 1, colspan: w.colspan });
          }
        }
        rowIntervals.sort((a, b) => a.start - b.start);
        const cidx = rowIntervals.findIndex((x) => x.id === id);
        for (let k = cidx - 1; k >= 0; k--) {
          const prev = rowIntervals[k];
          const next = rowIntervals[k + 1];
          if (prev.end >= next.start) {
            const newEnd = next.start - 1;
            const newStart = newEnd - prev.colspan + 1;
            if (newStart < 1) return { me: { id, start: meStart, end: meEnd }, changes: [] };
            const w = working.get(prev.id);
            w.start = newStart;
            prev.start = newStart;
            prev.end = newEnd;
            changed = true;
          }
        }
      }
    }

    // Apply back
    for (const [key, w] of working.entries()) {
      const it = this.getItem(key);
      if (it.start !== w.start) {
        it.start = w.start;
        changes.push({ id: it.id, start: it.start, colspan: it.colspan, oldStart: originalStarts.get(it.id) });
      }
    }
    // Update my span
    if (item.colspan !== finalSpan) {
      item.colspan = finalSpan;
      changes.push({ id: item.id, start: item.start, colspan: item.colspan, oldStart: originalStarts.get(item.id) });
    }
    return { me: { id, start: item.start, end: item.start + item.colspan - 1 }, changes };
  }

  // ---------- Phase 6: rows management ----------
  addRow() {
    this.totalRows = Math.max(1, (this.totalRows || 1) + 1);
    return this.totalRows;
  }

  /**
   * Remove empty rows from the bottom (no items occupying highest rows)
   */
  trimTrailingEmptyRows() {
    let maxOccupiedRow = 0;
    for (const it of this.items) {
      const rs = it.rowstart ?? 1;
      const re = rs + (it.rowspan ?? 1) - 1;
      maxOccupiedRow = Math.max(maxOccupiedRow, re);
    }
    const newTotal = Math.max(1, maxOccupiedRow);
    const changed = newTotal !== this.totalRows;
    this.totalRows = newTotal;
    return { trimmed: changed, totalRows: this.totalRows };
  }

  /**
   * Vertical resize (change rowstart/rowspan) if space allows. No vertical nudging yet.
   */
  resizeVertical(id, newRowstart, newRowspan) {
    const item = this.getItem(id);
    if (!item) throw new Error(`Item ${id} not found`);
    const rs = Math.max(1, Math.min(newRowstart, this.totalRows));
    const maxSpan = Math.max(1, this.totalRows - rs + 1);
    const span = Math.max(1, Math.min(newRowspan, maxSpan));
    // Validate occupancy
    const ok = this.canPlaceAt(item.start, item.colspan, id, rs, span);
    if (!ok) {
      return { applied: false, reason: "collision" };
    }
    const old = { rowstart: item.rowstart, rowspan: item.rowspan };
    item.rowstart = rs;
    item.rowspan = span;
    this.reorderByStart();
    const changes = [
      { id: item.id, start: item.start, colspan: item.colspan, rowstart: item.rowstart, rowspan: item.rowspan },
    ];
    return { applied: true, changes, old };
  }

  /**
   * Move item to a new row and start if possible. Horizontal reflow within the target row is supported via mode.
   */
  moveItemToPosition(id, targetRow, targetStart, mode = "absolute") {
    const item = this.getItem(id);
    if (!item) throw new Error(`Item ${id} not found`);
    const originalRow = item.rowstart ?? 1;
    const original = { rowstart: originalRow, start: item.start };
    const row = Math.max(1, Math.min(targetRow || originalRow, this.totalRows));
    // First try absolute placement
    if (this.canPlaceAt(targetStart, item.colspan, id, row, item.rowspan ?? 1)) {
      item.rowstart = row;
      item.start = targetStart;
      this.reorderByStart();
      return { moved: true, reflowed: false, old: original, changes: [{ id, start: item.start, colspan: item.colspan, rowstart: item.rowstart, rowspan: item.rowspan }] };
    }
    // If allowed, attempt horizontal reflow within target row using existing helper
    const savedRow = item.rowstart;
    try {
      item.rowstart = row; // temporarily set to influence intervals for the row
      const result = this.moveItemToStart(id, targetStart, mode);
      if (result && result.moved) {
        // Ensure row persisted
        item.rowstart = row;
        this.reorderByStart();
        // annotate changes with row info
        const changes = (result.changes || []).map((ch) => ({ ...ch, rowstart: this.getItem(ch.id)?.rowstart }));
        return { moved: true, reflowed: !!result.reflowed, old: original, changes };
      }
      // Restore row on failure
      item.rowstart = savedRow;
      return { moved: false, reflowed: false, old: original };
    } catch (e) {
      item.rowstart = savedRow;
      throw e;
    }
  }
}
