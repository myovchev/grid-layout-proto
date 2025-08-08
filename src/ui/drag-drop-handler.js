/**
 * Grid Drag & Drop Handler Module
 *
 * Handles moving grid items horizontally by start line with visual feedback
 */

import { EVENTS } from "../core/event-bus.js";

export class GridDragDropHandler {
  constructor(eventBus, gridState, domManager, validator) {
    this.eventBus = eventBus;
    this.gridState = gridState;
    this.domManager = domManager;
    this.validator = validator;

    this.dragging = false;
    this.item = null;
    this.element = null;
  this.startX = 0;
  this.startY = 0;
  this.clickOffsetX = 0; // mouse position inside the item at drag start (px)
    this.dragGhost = null;
    this.validStarts = [];
    this.targetStart = null;

    this.gridContainer = document.getElementById("grid-container");
  this.gridOverlay = null;
  // Cached grid metrics for accurate snapping with gaps
  this._trackWidth = 0;
  this._colGap = 0;

    this.eventBus.on(EVENTS.USER_DRAG_START, this.onDragStart.bind(this));
  }

  onDragStart({ itemId, element, startX, startY }) {
    if (this.dragging) return;
    const item = this.gridState.getItem(itemId);
    if (!item) return;

    this.dragging = true;
    this.item = item;
    this.element = element;
  this.startX = startX;
  this.startY = startY ?? 0;

  // Calculate cursor offset inside the element to preserve relative position
  const elementRect = element.getBoundingClientRect();
  this.clickOffsetX = startX - elementRect.left;

  // Cache grid metrics (track width and column gap) for precise math
  this.computeGridMetrics();

    // Valid start positions: any that can place item without overlap
    this.validStarts = this.computeValidDropStarts(item.colspan, itemId);

  this.dragGhost = this.domManager.createDragGhost(element);
  this.domManager.setDragGhostValidity(true);
    this.domManager.showDropIndicators(this.validStarts, item.start, item.colspan);

  // Activate overlay and dimming similar to resize
  this.ensureOverlay();
  this.gridContainer.classList.add("resizing-active");

    document.addEventListener("mousemove", this.onPointerMove);
    document.addEventListener("mouseup", this.onPointerUp);
  }

  onPointerMove = (event) => {
    if (!this.dragging) return;
    const rect = this.gridContainer.getBoundingClientRect();
    const targetStart = this.xToStart(event.clientX, this.item.colspan);
    this.targetStart = targetStart;
    // Compute targetRow from Y using approximate row height from element
    const style = getComputedStyle(this.gridContainer);
    const rowGap = parseFloat(style.rowGap || style.gap) || 0;
    const itemRect = this.element.getBoundingClientRect();
    const rowHeight = itemRect.height; // track height approximation
    const yWithin = event.clientY - rect.top;
    let targetRow = Math.floor(yWithin / (rowHeight + rowGap)) + 1;
    targetRow = Math.max(1, Math.min(targetRow, Math.max(1, this.gridState.totalRows || 1)));

    // Move ghost in 2D
    this.domManager.updateDragGhostPosition2D(targetRow, targetStart, this.item.colspan);

    // Preview validity using 2D-aware validator (row + start)
    let preview = null;
    if (this.validator && typeof this.validator.previewMove2D === "function") {
      preview = this.validator.previewMove2D(this.item.id, targetRow, targetStart);
      // If the validator suggests a different effective start (due to reflow), reflect it in the ghost
      if (preview && preview.valid && typeof preview.finalStart === "number") {
        this.domManager.updateDragGhostPosition2D(targetRow, preview.finalStart, this.item.colspan);
      }
    }
    const isValid = !!(preview && preview.valid);
    this.domManager.setDragGhostValidity(isValid);
    this.eventBus.emit(EVENTS.DRAG_PREVIEW_UPDATED, {
      itemId: this.item.id,
      targetStart,
      targetRow,
      preview,
    });
    this._targetRow = targetRow;
  };

  // No additional helpers needed; validity is determined by canPlaceAt at the snapped start

  onPointerUp = () => {
    if (!this.dragging) return;
    const target = this.targetStart ?? this.item.start;
    const rect = this.gridContainer.getBoundingClientRect();
    // Provide last known preview if available by recomputing quickly (defensive)
    let preview = null;
    if (this.validator && typeof this.validator.previewMove2D === "function" && typeof this._targetRow === "number") {
      preview = this.validator.previewMove2D(this.item.id, this._targetRow, target);
    }
    this.eventBus.emit(EVENTS.USER_DRAG_END, {
      itemId: this.item.id,
      targetStart: target,
      targetRow: this._targetRow,
      preview,
    });
    this.cleanup();
  };

  computeValidDropStarts(span, excludeId) {
    const starts = [];
    for (let s = 1; s <= this.gridState.maxColumns - span + 1; s++) {
      if (this.gridState.canPlaceAt(s, span, excludeId)) starts.push(s);
    }
    return starts;
  }

  xToStart(clientX, span) {
  const rect = this.gridContainer.getBoundingClientRect();
  // Translate the mouse X to the intended left edge of the ghost by
  // subtracting the click offset captured on mousedown.
  const leftEdgeX = clientX - rect.left - this.clickOffsetX;
  // Use accurate track width with column gaps
  const trackPlusGap = this._trackWidth + this._colGap;
  let startIdx = Math.floor(leftEdgeX / trackPlusGap); // zero-based index
  // Convert to 1-based grid start line
  let start = startIdx + 1;
  // Clamp to valid range accounting for span
  const maxStart = this.gridState.maxColumns - span + 1;
  if (!isFinite(start)) start = 1;
  start = Math.max(1, Math.min(start, maxStart));
  return start;
  }

  cleanup() {
    document.removeEventListener("mousemove", this.onPointerMove);
    document.removeEventListener("mouseup", this.onPointerUp);
  if (this.dragGhost) this.dragGhost.remove();
    this.domManager.clearDropIndicators();
  if (this.gridOverlay) this.gridOverlay.classList.remove("active");
  if (this.gridContainer) this.gridContainer.classList.remove("resizing-active");
    this.dragging = false;
    this.item = null;
    this.element = null;
    this.startX = 0;
  this.clickOffsetX = 0;
    this.dragGhost = null;
    this.validStarts = [];
    this.targetStart = null;
  this._trackWidth = 0;
  this._colGap = 0;
  this._targetRow = undefined;
  }

  ensureOverlay() {
    if (!this.gridOverlay) {
      // Reuse the same overlay as resize handler if present; otherwise create a simple one
      let overlay = this.gridContainer.parentNode.querySelector(".grid-overlay");
      if (!overlay) {
        overlay = document.createElement("div");
        overlay.className = "grid-overlay";
        this.gridContainer.parentNode.appendChild(overlay);
      }
      this.gridOverlay = overlay;
    }
    this.gridOverlay.classList.add("active");
    // Populate column indicators if empty
    if (!this.gridOverlay.childElementCount) {
      const cols = this.gridState.maxColumns;
      this.gridOverlay.innerHTML = "";
      const step = this._trackWidth + this._colGap;
      for (let i = 1; i < cols; i++) {
        const indicator = document.createElement("div");
        indicator.className = "column-indicator";
        indicator.style.left = step * i + "px";
        this.gridOverlay.appendChild(indicator);
      }
    }
  // Always ensure row indicators are up to date for move operations
  this.updateGridOverlayVertical();
  }

  computeGridMetrics() {
    const style = getComputedStyle(this.gridContainer);
    const rawCols =
      style.getPropertyValue("--grid-columns") ||
      this.gridContainer.style.getPropertyValue("--grid-columns") ||
      this.gridState.maxColumns;
    const colsVar = parseInt(rawCols);
    const cols = Number.isFinite(colsVar) && colsVar > 0 ? colsVar : this.gridState.maxColumns;
    const rect = this.gridContainer.getBoundingClientRect();
    const colGapStr = style.columnGap || style.gap || "0px";
    const colGap = parseFloat(colGapStr) || 0;
    // Track width excludes gaps: (total width - total gaps) / cols
    const trackWidth = (rect.width - colGap * (cols - 1)) / cols;
    this._colGap = Math.max(0, trackWidth >= 0 ? colGap : 0);
    this._trackWidth = Math.max(0, trackWidth);
  }

  /**
   * Update horizontal row indicators in the shared grid overlay.
   * Uses per-row height derived from the dragged element and its rowspan.
   */
  updateGridOverlayVertical() {
    if (!this.gridOverlay || !this.element) return;
    // Remove previous row indicators
    this.gridOverlay.querySelectorAll('.row-indicator').forEach((el) => el.remove());
    const style = getComputedStyle(this.gridContainer);
    const rowGap = parseFloat(style.rowGap || style.gap) || 0;
    const rect = this.element.getBoundingClientRect();
    const span = Math.max(1, this.item?.rowspan || 1);
    const perRowHeight = span > 1 ? (rect.height - rowGap * (span - 1)) / span : rect.height;
    const rows = Math.max(1, this.gridState.totalRows || 1);
    for (let r = 1; r < rows; r++) {
      const line = document.createElement('div');
      line.className = 'row-indicator';
      const y = r * (perRowHeight + rowGap);
      line.style.top = y + 'px';
      this.gridOverlay.appendChild(line);
    }
  }
}
