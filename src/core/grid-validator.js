/**
 * Grid Validation Module
 *
 * Handles validation logic for grid operations and layout constraints
 * @module GridValidator
 */

import { CONSTANTS } from "../config/constants.js";
import { screenSizes } from "../config/screen-sizes.js";

/**
 * Grid Validation and Layout Logic Class
 */
export class GridValidator {
  constructor(gridState) {
    this.gridState = gridState;
  }

  /**
   * Validate adding a new item with given colspan
   * @param {number} colspan - Number of columns for the new item
   * @param {string} screenSize - Current screen size
   * @returns {Object} Validation result with success flag and message
   */
  validateAddition(colspan, screenSize = "desktop") {
    const result = {
      valid: false,
      message: "",
      suggestion: null,
    };

    // Check basic colspan constraints
    if (colspan < CONSTANTS.MIN_COLSPAN) {
      result.message = `Colspan must be at least ${CONSTANTS.MIN_COLSPAN}`;
      return result;
    }

    if (colspan > this.gridState.maxColumns) {
      result.message = `Colspan cannot exceed ${this.gridState.maxColumns}`;
      return result;
    }

    // Check if there's enough space in ANY row (multi-row aware)
    if (!this.gridState.canAddItem(colspan)) {
      result.message = `No row has enough space for ${colspan} column${colspan > 1 ? "s" : ""}.`;
      // Suggest a span that fits somewhere if possible
      const suggestion = this.getAddCellColspan();
      if (suggestion && suggestion >= CONSTANTS.MIN_COLSPAN && suggestion !== colspan) {
        result.suggestion = `Try ${suggestion} column${suggestion > 1 ? "s" : ""} instead.`;
      }
      return result;
    }

    // Check screen size specific constraints (if needed)
    const screenSpecificValidation = this.validateScreenSizeConstraints(
      colspan,
      screenSize
    );
    if (!screenSpecificValidation.valid) {
      return screenSpecificValidation;
    }

    result.valid = true;
    result.message = "Item can be added successfully";
    return result;
  }

  /**
   * Validate resizing an existing item
   * @param {string} itemId - ID of the item to resize
   * @param {number} newColspan - New colspan value
   * @param {string} screenSize - Current screen size
   * @returns {Object} Validation result with success flag and message
   */
  validateResize(itemId, newColspan, screenSize = "desktop") {
    const result = {
      valid: false,
      message: "",
      suggestion: null,
    };

    const item = this.gridState.getItem(itemId);
    if (!item) {
      result.message = "Item not found";
      return result;
    }

    // Check basic colspan constraints
    if (newColspan < CONSTANTS.MIN_COLSPAN) {
      result.message = `Colspan must be at least ${CONSTANTS.MIN_COLSPAN}`;
      return result;
    }

    if (newColspan > this.gridState.maxColumns) {
      result.message = `Colspan cannot exceed ${this.gridState.maxColumns}`;
      return result;
    }

    // Calculate column difference
    const currentColspan = item.colspan;
    const columnDifference = newColspan - currentColspan;

    // If expanding, check if there's enough space
    if (
      columnDifference > 0 &&
      columnDifference > this.gridState.remainingColumns
    ) {
      const excess = columnDifference - this.gridState.remainingColumns;
      result.message = `Cannot resize: would exceed maximum columns by ${excess}`;

      // Suggest maximum possible colspan
      const maxPossible = currentColspan + this.gridState.remainingColumns;
      if (maxPossible > currentColspan) {
        result.suggestion = `Maximum possible size: ${maxPossible} columns`;
      }
      return result;
    }

    result.valid = true;
    result.message = "Item can be resized successfully";
    return result;
  }

  /**
   * Validate screen size change
   * @param {string} newScreenSize - New screen size to validate
   * @returns {Object} Validation result with success flag and message
   */
  validateScreenSizeChange(newScreenSize) {
    const result = {
      valid: false,
      message: "",
      warnings: [],
    };

    // Check if screen size is supported
    const supportedSizes = Object.keys(screenSizes);
    if (!supportedSizes.includes(newScreenSize)) {
      result.message = `Unsupported screen size: ${newScreenSize}`;
      return result;
    }

    // Check if current grid layout will work with new screen size
    const layoutValidation = this.validateLayoutForScreenSize(newScreenSize);
    if (!layoutValidation.valid) {
      result.warnings = layoutValidation.warnings;
    }

    result.valid = true;
    result.message = "Screen size change is valid";
    return result;
  }

  /**
   * Validate screen size specific constraints
   * @param {number} colspan - Number of columns
   * @param {string} screenSize - Screen size to validate for
   * @returns {Object} Validation result
   */
  validateScreenSizeConstraints(colspan, screenSize) {
    const result = {
      valid: true,
      message: "",
    };

    // Add any screen-size specific validation logic here
    // For example, mobile might have different optimal colspan ranges

    switch (screenSize) {
      case "mobile":
        // On mobile, very large colspans might not be ideal
        // Use a soft threshold based on configuration: more than half of max columns
  if (colspan > Math.floor(this.gridState.maxColumns / 2)) {
          result.message = "Large columns may not display well on mobile";
          // Still valid, just a warning
        }
        break;
      case "tablet":
        // Tablet-specific validation if needed
        break;
      default:
        // Desktop 
        break;
    }

    return result;
  }

  /**
   * Validate current layout for a specific screen size
   * @param {string} screenSize - Screen size to validate layout for
   * @returns {Object} Validation result with warnings
   */
  validateLayoutForScreenSize(screenSize) {
    const result = {
      valid: true,
      warnings: [],
    };

    // Check if any items might have display issues on the new screen size
    this.gridState.items.forEach((item) => {
  if (screenSize === "mobile" && item.colspan > Math.floor(this.gridState.maxColumns / 2)) {
        result.warnings.push(
          `Item with ${item.colspan} columns may be too wide for mobile`
        );
      }
    });

    return result;
  }

  /**
   * Validate entire grid state
   * @returns {Object} Comprehensive validation result
   */
  validateEntireGrid() {
    const result = {
      valid: true,
      errors: [],
      warnings: [],
      summary: {},
    };

    try {
      // Check basic grid constraints
      this.gridState.validateGridConstraints();

      // Check individual items
      this.gridState.items.forEach((item, index) => {
        if (!item.id || typeof item.id !== "string") {
          result.errors.push(`Item at index ${index} has invalid ID`);
          result.valid = false;
        }

        if (
          item.colspan < CONSTANTS.MIN_COLSPAN ||
          item.colspan > this.gridState.maxColumns
        ) {
          result.errors.push(
            `Item ${item.id} has invalid colspan: ${item.colspan}`
          );
          result.valid = false;
        }
      });

      // Add summary information
      result.summary = {
        totalItems: this.gridState.totalItems,
        usedColumns: this.gridState.usedColumns,
        remainingColumns: this.gridState.remainingColumns,
        utilizationPercentage: Math.round(
          (this.gridState.usedColumns / this.gridState.maxColumns) * 100
        ),
      };
    } catch (error) {
      result.valid = false;
      result.errors.push(error.message);
    }

    return result;
  }

  /**
   * Get optimal colspan suggestion based on remaining space
   * @returns {number} Suggested colspan value
   */
  getOptimalColspanSuggestion() {
  const remaining = this.gridState.remainingColumns;

  if (remaining === 0) return 0;

  // Start with the configured default, but do not exceed remaining or bounds
  const preferred = Math.min(CONSTANTS.DEFAULT_COLSPAN, this.gridState.maxColumns);

  // If enough space for preferred, use it
  if (remaining >= preferred) return preferred;

  // Otherwise, choose the largest value within [MIN_COLSPAN, remaining]
  return Math.max(CONSTANTS.MIN_COLSPAN, Math.min(remaining, preferred));
  }

  /**
   * Get the colspan to use when adding a new cell
   * Uses the configured optimal colspan OR the minimum that's possible to insert
   * @returns {number} Colspan value to use for new cell
   */
  getAddCellColspan() {
    // Prefer configured default, but ensure it fits in some row.
    const maxCols = this.gridState.maxColumns;
    const preferred = Math.min(CONSTANTS.DEFAULT_COLSPAN, maxCols);
    // Try preferred first, then decrease to min; as a fallback, try increasing up to max if no smaller fits
    const rows = Math.max(1, this.gridState.totalRows || 1);
    const fitsSpan = (span) => {
      if (span < CONSTANTS.MIN_COLSPAN || span > maxCols) return false;
      for (let r = 1; r <= rows; r++) {
        const gaps = this.gridState.getFreeGaps(undefined, r);
        if (gaps.some((g) => g.size >= span)) return true;
      }
      return false;
    };
    for (let s = preferred; s >= CONSTANTS.MIN_COLSPAN; s--) if (fitsSpan(s)) return s;
    for (let s = preferred + 1; s <= maxCols; s++) if (fitsSpan(s)) return s;
    return 0;
  }

  // ---- Phase 5: movement & start-aware resize validation ----

  /**
   * Preview a move without mutating state permanently.
   * Central source of truth for drag ghost validity and effective drop outcome.
   * @param {string} itemId
   * @param {number} targetStart
   * @returns {{valid:boolean, finalStart:number|null, mode:"absolute"|"insert-after"|null, reflow:boolean, changes:Array}}
   */
  previewMove(itemId, targetStart) {
    const item = this.gridState.getItem(itemId);
    if (!item) return { valid: false, finalStart: null, mode: null, reflow: false, changes: [] };
    const span = item.colspan;
    const clamped = Math.max(1, Math.min(targetStart, this.gridState.maxColumns - span + 1));
  const originalStart = item.start;
  const row = item.rowstart ?? 1;

    const snapshot = this.gridState.exportState();
    try {
      // Fast path: can place absolutely (including current footprint)
      if (this.gridState.canPlaceAt(clamped, span, itemId, row, item.rowspan ?? 1)) {
        return { valid: true, finalStart: clamped, mode: "absolute", reflow: false, changes: clamped !== originalStart ? [{ id: itemId, start: clamped, colspan: span, oldStart: originalStart }] : [] };
      }
      // Try with reflow/insert semantics; underlying state logic handles direction
      const result = this.gridState.moveItemToStart(itemId, clamped, "insert-after");
      if (result && result.moved) {
        const movedItem = this.gridState.getItem(itemId);
        const finalStart = movedItem ? movedItem.start : (result.changes?.find?.((ch) => ch.id === itemId)?.start ?? clamped);
        const changes = result.changes || [];
        const hasEffectiveChange = changes.length > 0 || finalStart !== originalStart;
        if (hasEffectiveChange) {
          return { valid: true, finalStart, mode: "insert-after", reflow: !!result.reflowed, changes };
        }
        // No-op outcome should be considered invalid for preview purposes
        return { valid: false, finalStart: null, mode: null, reflow: false, changes: [] };
      }
      return { valid: false, finalStart: null, mode: null, reflow: false, changes: [] };
    } finally {
      // Always restore snapshot
      this.gridState.importState(snapshot);
    }
  }

  validateMove(itemId, targetStart) {
    const item = this.gridState.getItem(itemId);
    if (!item) return { valid: false, adjustedStart: null, reason: "not-found" };
    const span = item.colspan;
    const clamped = Math.max(1, Math.min(targetStart, this.gridState.maxColumns - span + 1));
  if (this.gridState.canPlaceAt(clamped, span, itemId, item.rowstart ?? 1, item.rowspan ?? 1)) {
      return { valid: true, adjustedStart: clamped };
    }
    // Try reflow-right feasibility (lightweight check)
  const snapshot = this.gridState.exportState();
  const result = this.gridState.moveItemToStart(itemId, clamped, "insert-after");
  const moved = result.moved;
  // restore state
  this.gridState.importState(snapshot);
  if (moved) return { valid: true, adjustedStart: clamped, reason: "reflow-required" };
    return { valid: false, adjustedStart: null, reason: "collision" };
  }

  /**
   * Preview a 2D move (row + start) without mutating state.
   * @param {string} itemId
   * @param {number} targetRow
   * @param {number} targetStart
   */
  previewMove2D(itemId, targetRow, targetStart) {
    const item = this.gridState.getItem(itemId);
    if (!item) return { valid: false };
    const row = Math.max(1, Math.min(targetRow || (item.rowstart ?? 1), this.gridState.totalRows || 1));
    const span = item.colspan;
    const clampedStart = Math.max(1, Math.min(targetStart, this.gridState.maxColumns - span + 1));
    const snapshot = this.gridState.exportState();
    try {
      if (this.gridState.canPlaceAt(clampedStart, span, itemId, row, item.rowspan ?? 1)) {
        return { valid: true, finalStart: clampedStart, finalRow: row, mode: "absolute" };
      }
      const savedRow = item.rowstart;
      item.rowstart = row;
      const res = this.gridState.moveItemToStart(itemId, clampedStart, "insert-after");
      const moved = !!(res && res.moved);
      const finalStart = moved ? (this.gridState.getItem(itemId)?.start ?? clampedStart) : null;
      const changes = moved ? res.changes || [] : [];
      return { valid: moved, finalStart, finalRow: row, mode: moved ? "insert-after" : null, changes };
    } finally {
      this.gridState.importState(snapshot);
    }
  }

  validateResizeLeft(itemId, newSpan) {
    const item = this.gridState.getItem(itemId);
    if (!item) return { valid: false, reason: "not-found" };
  newSpan = Math.max(CONSTANTS.MIN_COLSPAN, Math.min(newSpan, this.gridState.maxColumns));
    const currentSpan = item.colspan;
    const desiredStart = item.start + currentSpan - newSpan; // keep right edge fixed
    let clampedStart;
    if (newSpan >= currentSpan) {
      const maxShiftLeft = this.gridState.getFreeSpaceLeftOf(itemId);
      const minAllowed = Math.max(1, item.start - maxShiftLeft);
      const maxAllowed = item.start;
      clampedStart = Math.max(minAllowed, Math.min(desiredStart, maxAllowed));
    } else {
      const end = item.start + currentSpan - 1;
      const minAllowed = item.start;
      const maxAllowed = end;
      clampedStart = Math.max(minAllowed, Math.min(desiredStart, maxAllowed));
    }
    const finalSpan = currentSpan + (item.start - clampedStart);
  const ok = this.gridState.canPlaceAt(clampedStart, finalSpan, itemId, item.rowstart ?? 1, item.rowspan ?? 1);
    return { valid: ok, finalStart: clampedStart, finalSpan };
  }

  validateResizeRight(itemId, newSpan) {
    const item = this.gridState.getItem(itemId);
    if (!item) return { valid: false, reason: "not-found" };
  newSpan = Math.max(CONSTANTS.MIN_COLSPAN, Math.min(newSpan, this.gridState.maxColumns));
    const maxRight = this.gridState.getFreeSpaceRightOf(itemId) + item.colspan;
    const finalSpan = Math.min(newSpan, maxRight);
  const ok = this.gridState.canPlaceAt(item.start, finalSpan, itemId, item.rowstart ?? 1, item.rowspan ?? 1);
    return { valid: ok, finalStart: item.start, finalSpan };
  }

  computeFreeSpaceLeft(itemId) {
    return this.gridState.getFreeSpaceLeftOf(itemId);
  }

  computeFreeSpaceRight(itemId) {
    return this.gridState.getFreeSpaceRightOf(itemId);
  }
}
