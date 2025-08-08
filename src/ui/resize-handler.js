/**
 * Grid Resize Handler Module
 *
 * Handles interactive resizing of grid items with drag functionality
 * @module GridResizeHandler
 */

import { EVENTS } from "../core/event-bus.js";
import { gridConfig } from "../config/grid-config.js";
import { CONSTANTS } from "../config/constants.js";

/**
 * Grid Resize Handler Class
 */
export class GridResizeHandler {
  constructor(eventBus, gridState, domManager) {
    this.eventBus = eventBus;
    this.gridState = gridState;
    this.domManager = domManager;

    this.isResizing = false;
    this.currentItem = null;
    this.currentElement = null;
    this.startX = 0;
    this.startColspan = 0;
    this.gridContainer = null;
    this.resizeGhost = null;
    this.gridOverlay = null;
  this.side = "right"; // default
  this.startStart = 0; // original start

    this.setupEventListeners();
    this.initializeDOM();
  }

  /**
   * Initialize DOM elements and setup
   */
  initializeDOM() {
    this.gridContainer = document.getElementById("grid-container");
    if (!this.gridContainer) {
      throw new Error("Grid container not found");
    }

    // Create grid overlay for column indicators
    this.gridOverlay = document.createElement("div");
    this.gridOverlay.className = "grid-overlay";
    this.gridContainer.parentNode.appendChild(this.gridOverlay);

    // Position overlay relative to grid container
    this.gridContainer.parentNode.style.position = "relative";
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    this.eventBus.on(
      EVENTS.USER_RESIZE_START,
      this.handleResizeStart.bind(this)
    );

    // Global mouse events for drag handling
    document.addEventListener("mousemove", this.handleMouseMove.bind(this));
    document.addEventListener("mouseup", this.handleMouseUp.bind(this));

    // Keyboard support
    document.addEventListener("keydown", this.handleKeyDown.bind(this));
  }

  /**
   * Handle resize start
   * @param {Object} data - Event data containing itemId, element, startX
   */
  handleResizeStart(data) {
    if (this.isResizing) return;

  const { itemId, element, startX, side } = data;
    const item = this.gridState.getItem(itemId);

    if (!item) {
      console.warn("Item not found for resize:", itemId);
      return;
    }

    this.isResizing = true;
    this.currentItem = item;
    this.currentElement = element;
    this.startX = startX;
    this.startColspan = item.colspan;
  this.side = side || "right";
  this.startStart = item.start;

    // Add resizing class to element and container
    element.classList.add("resizing");
    this.gridContainer.classList.add("resizing-active");

    // Create resize ghost
    this.createResizeGhost();

    // Show grid overlay with column indicators
    this.showGridOverlay();

    // Prevent text selection during resize
    document.body.style.userSelect = "none";
    document.body.style.webkitUserSelect = "none";

    console.log(
      `Started resizing item ${itemId} from ${this.startColspan} columns`
    );
  }

  /**
   * Handle mouse move during resize
   * @param {MouseEvent} event
   */
  handleMouseMove(event) {
    if (!this.isResizing || !this.currentItem) return;

    const deltaX = event.clientX - this.startX;
    const containerRect = this.gridContainer.getBoundingClientRect();
    const columnWidth = containerRect.width / this.gridState.maxColumns;

    let previewColspan = this.startColspan;
  if (this.side === "right") {
  const columnsChange = Math.round(deltaX / columnWidth);
  const desired = Math.max(CONSTANTS.MIN_COLSPAN, Math.min(this.startColspan + columnsChange, this.gridState.maxColumns));
      // Snapshot entire state, simulate, then restore
      const snapshot = this.gridState.exportState();
      const result = this.gridState.resizeRight(this.currentItem.id, desired);
      const finalSpan = result.finalSpan;
      this.gridState.importState(snapshot);
      previewColspan = finalSpan;
      this.updateResizeGhost(previewColspan);
      this.updateGridOverlay(previewColspan);
    } else {
  const columnsChange = Math.round(-deltaX / columnWidth); // drag left increases span
  const desiredSpan = Math.max(CONSTANTS.MIN_COLSPAN, Math.min(this.startColspan + columnsChange, this.gridState.maxColumns));
      // Snapshot entire state, simulate, then restore
      const snapshot = this.gridState.exportState();
      const { finalSpan, finalStart } = this.gridState.resizeLeft(this.currentItem.id, desiredSpan);
      this.gridState.importState(snapshot);
      previewColspan = finalSpan;
      // update size and position for left expansion
      this.updateResizeGhost(previewColspan);
      if (finalStart !== undefined) {
        const left = (finalStart - 1) * columnWidth;
        this.resizeGhost.style.left = left + "px";
      }
      this.updateGridOverlay(previewColspan);
    }
  }

  /**
   * Handle mouse up (end resize)
   * @param {MouseEvent} event
   */
  handleMouseUp(event) {
    if (!this.isResizing || !this.currentItem) return;

    const deltaX = event.clientX - this.startX;
    const containerRect = this.gridContainer.getBoundingClientRect();
    const columnWidth = containerRect.width / this.gridState.maxColumns;

    let finalColspan = this.startColspan;
    let newStart = this.currentItem.start;
    let changeList = [];
    if (this.side === "right") {
  const columnsChange = Math.round(deltaX / columnWidth);
  const desired = Math.max(CONSTANTS.MIN_COLSPAN, Math.min(this.startColspan + columnsChange, this.gridState.maxColumns));
      const result = this.gridState.resizeRight(this.currentItem.id, desired);
      finalColspan = result.finalSpan;
      changeList = result.changes || [];
      // Update DOM for all changes
      changeList.forEach((ch) => {
        this.domManager.updateGridItemElement(ch.id, { start: ch.start, colspan: ch.colspan });
      });
    } else {
  const columnsChange = Math.round(-deltaX / columnWidth);
  const desiredSpan = Math.max(CONSTANTS.MIN_COLSPAN, Math.min(this.startColspan + columnsChange, this.gridState.maxColumns));
      const result = this.gridState.resizeLeft(this.currentItem.id, desiredSpan);
      finalColspan = result.finalSpan;
      newStart = result.finalStart;
      changeList = result.changes || [];
      changeList.forEach((ch) => {
        this.domManager.updateGridItemElement(ch.id, { start: ch.start, colspan: ch.colspan });
      });
    }

    // Sync orders in DOM after state reorder
    this.domManager.syncItemOrders(this.gridState.items);

    // Emit grid state change event
    this.eventBus.emit(EVENTS.GRID_ITEM_UPDATED, {
      itemId: this.currentItem.id,
      oldColspan: this.startColspan,
      newColspan: finalColspan,
      newStart,
      side: this.side,
    });
    this.eventBus.emit(EVENTS.GRID_LAYOUT_CHANGED, { reason: "resize", changes: changeList });
    this.eventBus.emit(EVENTS.STATUS_UPDATE_NEEDED);

    this.endResize();
  }

  /**
   * Handle keyboard shortcuts during resize
   * @param {KeyboardEvent} event
   */
  handleKeyDown(event) {
    if (!this.isResizing) return;

    switch (event.key) {
      case "Escape":
        event.preventDefault();
        this.cancelResize();
        break;
      case "Enter":
        event.preventDefault();
        // Commit current ghost size
        if (this.resizeGhost) {
          const ghostColspan =
            parseInt(this.resizeGhost.dataset.colspan) || this.startColspan;
          this.commitResize(ghostColspan);
        }
        break;
    }
  }

  /**
   * Create resize ghost element
   */
  createResizeGhost() {
    if (!this.currentElement) return;

    this.resizeGhost = document.createElement("div");
    this.resizeGhost.className = "resize-ghost";
    this.resizeGhost.dataset.colspan = this.startColspan;

    // Position ghost over current element
    const rect = this.currentElement.getBoundingClientRect();
    const containerRect = this.gridContainer.getBoundingClientRect();

    this.resizeGhost.style.left = rect.left - containerRect.left + "px";
    this.resizeGhost.style.top = rect.top - containerRect.top + "px";
    this.resizeGhost.style.width = rect.width + "px";
    this.resizeGhost.style.height = rect.height + "px";

    this.gridContainer.appendChild(this.resizeGhost);
  }

  /**
   * Update resize ghost size
   * @param {number} colspan - New column span
   */
  updateResizeGhost(colspan) {
    if (!this.resizeGhost || !this.currentElement) return;

    const containerRect = this.gridContainer.getBoundingClientRect();
    const columnWidth = containerRect.width / this.gridState.maxColumns;
    const gap = parseInt(getComputedStyle(this.gridContainer).gap) || 3;

    // Calculate new width based on colspan
    const newWidth = columnWidth * colspan - gap;

    this.resizeGhost.style.width = newWidth + "px";
    this.resizeGhost.dataset.colspan = colspan;

    // Update ghost opacity based on validity
    const isValid =
      colspan <= this.currentItem.colspan + this.gridState.remainingColumns;
    this.resizeGhost.style.opacity = isValid ? "0.6" : "0.3";
    this.resizeGhost.style.borderColor = isValid
      ? "var(--primary-color)"
      : "var(--danger-color)";
  }

  /**
   * Show grid overlay with column indicators
   */
  showGridOverlay() {
    if (!this.gridOverlay) return;

    this.gridOverlay.classList.add("active");
    this.gridOverlay.innerHTML = "";

    const containerRect = this.gridContainer.getBoundingClientRect();
    const columnWidth = containerRect.width / this.gridState.maxColumns;

    // Create column indicators
    for (let i = 1; i < this.gridState.maxColumns; i++) {
      const indicator = document.createElement("div");
      indicator.className = "column-indicator";
      indicator.style.left = columnWidth * i + "px";
      this.gridOverlay.appendChild(indicator);
    }
  }

  /**
   * Update grid overlay indicators
   * @param {number} colspan - Current preview colspan
   */
  updateGridOverlay(colspan) {
    // Could highlight valid drop zones or column boundaries here
    // For now, the static indicators are sufficient
  }

  /**
   * Hide grid overlay
   */
  hideGridOverlay() {
    if (this.gridOverlay) {
      this.gridOverlay.classList.remove("active");
    }
  }

  /**
   * End resize operation
   */
  endResize() {
    this.isResizing = false;

    // Remove resizing class from element and container
    if (this.currentElement) {
      this.currentElement.classList.remove("resizing");
    }
    if (this.gridContainer) {
      this.gridContainer.classList.remove("resizing-active");
    }

    // Remove ghost element
    if (this.resizeGhost) {
      this.resizeGhost.remove();
      this.resizeGhost = null;
    }

    // Hide grid overlay
    this.hideGridOverlay();

    // Restore text selection
    document.body.style.userSelect = "";
    document.body.style.webkitUserSelect = "";

    // Reset state
    this.currentItem = null;
    this.currentElement = null;
    this.startX = 0;
    this.startColspan = 0;
  }

  /**
   * Cancel resize operation (revert to original size)
   */
  cancelResize() {
    console.log("Resize cancelled");
    this.endResize();
  }

  /**
   * Commit resize with specific colspan
   * @param {number} colspan - Final column span
   */
  commitResize(colspan) {
    if (!this.currentItem) return;

    try {
      this.gridState.updateItem(this.currentItem.id, { colspan });
      this.domManager.updateGridItemElement(this.currentItem.id, { colspan });

      this.eventBus.emit(EVENTS.GRID_ITEM_UPDATED, {
        itemId: this.currentItem.id,
        oldColspan: this.startColspan,
        newColspan: colspan,
      });

      this.eventBus.emit(EVENTS.STATUS_UPDATE_NEEDED);

      console.log(
        `Committed resize: ${this.startColspan} -> ${colspan} columns`
      );
    } catch (error) {
      console.warn("Resize commit failed:", error.message);
    }

    this.endResize();
  }

  /**
   * Clean up event listeners and DOM elements
   */
  destroy() {
    document.removeEventListener("mousemove", this.handleMouseMove.bind(this));
    document.removeEventListener("mouseup", this.handleMouseUp.bind(this));
    document.removeEventListener("keydown", this.handleKeyDown.bind(this));

    if (this.gridOverlay) {
      this.gridOverlay.remove();
    }

    if (this.resizeGhost) {
      this.resizeGhost.remove();
    }
  }
}
