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
    return this.items.reduce((total, item) => total + item.colspan, 0);
  }

  /**
   * Calculate remaining available columns
   * @returns {number} Number of available columns
   */
  get remainingColumns() {
    return this.maxColumns - this.usedColumns;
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
      order: this.items.length,
      position: this.items.length, // Auto-calculated position (legacy)
      created: Date.now(),
    };

    // Compute first-fit placement by gaps; allow gaps to exist
    const start = this.findFirstFit(colspan);
    if (start == null) {
      // Fallback: pack to the right if still within bounds
      const lastEnd = this.getIntervals().reduce((e, i) => Math.max(e, i.end), 0);
      const candidateStart = Math.max(1, lastEnd + 1);
      if (!this.canPlaceAt(candidateStart, colspan)) {
        throw new Error("No valid placement found for new item");
      }
      newItem.start = candidateStart;
    } else {
      newItem.start = start;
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
    // Stable sort by start, then existing order
    this.items.sort((a, b) => {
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
    return (
      colspan <= this.remainingColumns &&
      colspan >= CONSTANTS.MIN_COLSPAN &&
      colspan <= this.maxColumns
    );
  }

  /**
   * Validate current grid constraints
   * @returns {boolean} True if constraints are valid
   * @throws {Error} If constraints are violated
   */
  validateGridConstraints() {
    const totalColumns = this.usedColumns;
    if (totalColumns > this.maxColumns) {
      throw new Error(
        `Grid constraint violation: ${totalColumns} columns used, maximum is ${this.maxColumns}`
      );
    }
    // Additionally ensure no overlaps and bounds for start-based model
    const intervals = this.getIntervals();
    for (const I of intervals) {
      if (I.start < 1 || I.end > this.maxColumns) {
        throw new Error(`Item ${I.id} out of bounds`);
      }
    }
    for (let i = 0; i < intervals.length - 1; i++) {
      const a = intervals[i];
      const b = intervals[i + 1];
      if (a.end >= b.start) {
        throw new Error(`Overlap between ${a.id} and ${b.id}`);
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
      timestamp: Date.now(),
      config: { ...gridConfig },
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
      lastEnd = Math.min(this.maxColumns, item.start + item.colspan - 1);
    }
    this.reorderByStart();
    this.validateGridConstraints();
    console.log("Imported grid state:", this.exportState());
  }

  // ---------- Phase 5 helpers: intervals, gaps, placement ----------

  /**
   * Get intervals sorted by start; optionally exclude an id
   */
  getIntervals(excludeId) {
    const items = this.items
      .filter((i) => i.id !== excludeId)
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
  getFreeGaps(excludeId) {
    const intervals = this.getIntervals(excludeId);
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
  findFirstFit(span) {
    const gaps = this.getFreeGaps();
    const g = gaps.find((g) => g.size >= span);
    return g ? g.start : null;
  }

  /**
   * Check if an item can be placed at start with span; optionally exclude an existing id
   */
  canPlaceAt(start, span, excludeId) {
  if (start < 1 || start + span - 1 > this.maxColumns) return false;
    const intervals = this.getIntervals(excludeId);
    const s = start;
    const e = start + span - 1;
    for (const I of intervals) {
      if (Math.max(s, I.start) <= Math.min(e, I.end)) {
        return false;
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
    const originalStarts = new Map(this.items.map((it) => [it.id, it.start]));

    if (this.canPlaceAt(targetStart, span, id)) {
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
        const temp = this.getIntervals(id);
        const candidate = { id, start: startVal, end: startVal + span - 1 };
        const joined = [...temp, candidate].sort((a, b) => a.start - b.start);
        // Recompute sequentially ensuring no overlap
        let overflow = false;
        for (let i = 0; i < joined.length - 1; i++) {
          const a = joined[i];
          const b = joined[i + 1];
          if (a.end >= b.start) {
            const shift = a.end - b.start + 1;
            b.start += shift;
            b.end += shift;
            if (b.end > this.maxColumns) overflow = true;
          }
          if (overflow) break;
        }
        // Final boundary check
        if (!overflow) {
          const last = joined[joined.length - 1];
          if (last.end > this.maxColumns) overflow = true;
        }
        if (overflow) return { ok: false };
        // Apply back to items using computed starts
        const changes = [];
        for (const J of joined) {
          if (J.id === id) {
            if (item.start !== J.start) {
              item.start = J.start;
            }
          } else {
            const it = this.getItem(J.id);
            if (it && it.start !== J.start) {
              it.start = J.start;
            }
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
        const temp = this.getIntervals(id);
        const candidate = { id, start: startVal, end: startVal + span - 1 };
        const joined = [...temp, candidate].sort((a, b) => a.start - b.start);
        const cidx = joined.findIndex((j) => j.id === id);
        // Check for overlap with right neighbor; left-cascade won't solve that
        if (cidx < joined.length - 1) {
          const right = joined[cidx + 1];
          if (candidate.end >= right.start) {
            return { ok: false };
          }
        }
        // Cascade left: shift previous items left if overlapping candidate/current
        let currentStart = candidate.start;
        for (let k = cidx - 1; k >= 0; k--) {
          const prev = joined[k];
          if (prev.end >= currentStart) {
            const newStart = currentStart - prev.colspan;
            if (newStart < 1) return { ok: false };
            prev.start = newStart;
            prev.end = newStart + prev.colspan - 1;
          }
          currentStart = prev.start; // next item must end before this start
        }
        // Apply back to items
        const changes = [];
        // Apply left neighbors first
        for (let k = 0; k < joined.length; k++) {
          const J = joined[k];
          if (J.id === id) continue;
          const it = this.getItem(J.id);
          if (it && it.start !== J.start) {
            it.start = J.start;
          }
        }
        // Set moved item
        if (item.start !== candidate.start) item.start = candidate.start;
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
        const intervals = this.getIntervals(id);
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
        const intervals = this.getIntervals(id);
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

    // Expanding: compute right cascade capacity and apply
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
    const intervals = this.getIntervals();
    const idx = intervals.findIndex((i) => i.id === id);
    if (idx === -1) return 0;
    let prevEnd = intervals[idx].end; // current end
    let capacity = 0;
    for (let j = idx + 1; j < intervals.length; j++) {
      const r = intervals[j];
      const gap = Math.max(0, r.start - prevEnd - 1);
      capacity += gap;
      prevEnd = r.end; // after packing, neighbor sits right after prevEnd
    }
    // trailing gap to boundary
    capacity += Math.max(0, this.maxColumns - prevEnd);
    return capacity;
  }

  _applyRightCascade(id, finalSpan) {
    // Assumes finalSpan is within capacity
    const item = this.getItem(id);
    const intervals = this.getIntervals();
    const idx = intervals.findIndex((i) => i.id === id);
    const me = { ...intervals[idx] };
    me.end = me.start + finalSpan - 1;
    const changes = [];
    const originalStarts = new Map(this.items.map((it) => [it.id, it.start]));

    // Apply to neighbors to the right
    let prevEnd = me.end;
    for (let j = idx + 1; j < intervals.length; j++) {
      const r = intervals[j];
      let newStart = r.start;
      if (prevEnd >= r.start) {
        newStart = prevEnd + 1;
      }
      const newEnd = newStart + r.colspan - 1;
      // Assign to real items
      const ref = this.getItem(r.id);
      if (ref.start !== newStart) {
        ref.start = newStart;
        changes.push({ id: ref.id, start: ref.start, colspan: ref.colspan, oldStart: originalStarts.get(ref.id) });
      }
      prevEnd = newEnd;
    }
    // Assign my new span
    if (item.colspan !== finalSpan) {
      item.colspan = finalSpan;
      changes.push({ id: item.id, start: item.start, colspan: item.colspan, oldStart: originalStarts.get(item.id) });
    }
    return { me, changes };
  }

  _computeLeftCascadeCapacity(id) {
    const intervals = this.getIntervals();
    const idx = intervals.findIndex((i) => i.id === id);
    if (idx === -1) return 0;
    let nextStart = intervals[idx].start; // current start
    let capacity = 0;
    for (let j = idx - 1; j >= 0; j--) {
      const l = intervals[j];
      const gap = Math.max(0, nextStart - l.end - 1);
      capacity += gap;
      nextStart = l.start; // after packing left, neighbor's end will be nextStart-1
    }
    // leading gap to column 1
    capacity += Math.max(0, nextStart - 1);
    return capacity;
  }

  _applyLeftCascade(id, finalSpan) {
    // Assumes finalSpan is within capacity
    const item = this.getItem(id);
    const intervals = this.getIntervals();
    const idx = intervals.findIndex((i) => i.id === id);
    const meEnd = intervals[idx].end; // keep right edge fixed
    const meStart = meEnd - finalSpan + 1;
    const changes = [];
    const originalStarts = new Map(this.items.map((it) => [it.id, it.start]));

    // Move left neighbors leftwards if overlapping
    let nextStart = meStart; // the start boundary that left neighbor's end must be before
    for (let j = idx - 1; j >= 0; j--) {
      const l = intervals[j];
      const desiredEnd = nextStart - 1;
      let newStart = l.start;
      const currentEnd = l.end;
      if (currentEnd >= nextStart) {
        // Need to shift left so that end = desiredEnd
        newStart = desiredEnd - l.colspan + 1;
        if (newStart < 1) newStart = 1; // should not happen if capacity checked
      }
      // Also ensure not overlapping its left neighbor by cascading pack-left behavior
      // We'll set nextStart for the next iteration as this newStart
      const ref = this.getItem(l.id);
      if (ref.start !== newStart) {
        ref.start = newStart;
        changes.push({ id: ref.id, start: ref.start, colspan: ref.colspan, oldStart: originalStarts.get(ref.id) });
      }
      nextStart = newStart;
    }
    // Assign my new start and span
    if (item.start !== meStart || item.colspan !== finalSpan) {
      const oldStart = originalStarts.get(item.id);
      item.start = meStart;
      item.colspan = finalSpan;
      changes.push({ id: item.id, start: item.start, colspan: item.colspan, oldStart });
    }
    return { me: { id, start: meStart, end: meEnd }, changes };
  }
}
