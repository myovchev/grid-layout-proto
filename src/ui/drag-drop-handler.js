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
    this.dragGhost = null;
    this.validStarts = [];
    this.targetStart = null;

    this.gridContainer = document.getElementById("grid-container");
  this.gridOverlay = null;

    this.eventBus.on(EVENTS.USER_DRAG_START, this.onDragStart.bind(this));
  }

  onDragStart({ itemId, element, startX }) {
    if (this.dragging) return;
    const item = this.gridState.getItem(itemId);
    if (!item) return;

    this.dragging = true;
    this.item = item;
    this.element = element;
    this.startX = startX;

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
    const targetStart = this.xToStart(event.clientX, this.item.colspan);
    this.targetStart = targetStart;
    // Move ghost to target line
    this.domManager.updateDragGhostPosition(targetStart, this.item.colspan);
    // Preview validity and effective drop using single source of truth (validator)
    let preview = null;
    if (this.validator && typeof this.validator.previewMove === "function") {
      preview = this.validator.previewMove(this.item.id, targetStart);
    }
    const isValid = !!(preview && preview.valid);
    this.domManager.setDragGhostValidity(isValid);
    this.eventBus.emit(EVENTS.DRAG_PREVIEW_UPDATED, {
      itemId: this.item.id,
      targetStart,
      preview,
    });
  };

  // No additional helpers needed; validity is determined by canPlaceAt at the snapped start

  onPointerUp = () => {
    if (!this.dragging) return;
    const target = this.targetStart ?? this.item.start;
    this.eventBus.emit(EVENTS.USER_DRAG_END, {
      itemId: this.item.id,
      targetStart: target,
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
    const columnWidth = rect.width / this.gridState.maxColumns;
    const relativeX = clientX - rect.left;
    let start = Math.floor(relativeX / columnWidth) + 1;
    start = Math.max(1, Math.min(start, this.gridState.maxColumns - span + 1));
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
    this.dragGhost = null;
    this.validStarts = [];
    this.targetStart = null;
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
      const rect = this.gridContainer.getBoundingClientRect();
      const cols = this.gridState.maxColumns;
      const columnWidth = rect.width / cols;
      this.gridOverlay.innerHTML = "";
      for (let i = 1; i < cols; i++) {
        const indicator = document.createElement("div");
        indicator.className = "column-indicator";
        indicator.style.left = columnWidth * i + "px";
        this.gridOverlay.appendChild(indicator);
      }
    }
  }
}
