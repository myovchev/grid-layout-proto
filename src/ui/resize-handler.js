/**
 * Grid Resize Handler Module
 *
 * Handles interactive resizing of grid items with drag functionality
 * @module GridResizeHandler
 */

import { EVENTS } from "../core/event-bus.js";
import { gridConfig } from "../config/grid-config.js";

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

    const { itemId, element, startX } = data;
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

    // Calculate new colspan based on mouse position
    const columnsChange = Math.round(deltaX / columnWidth);
    const newColspan = Math.max(
      1,
      Math.min(this.startColspan + columnsChange, this.gridState.maxColumns)
    );

    // Validate new colspan doesn't exceed available space
    const maxPossibleColspan =
      this.currentItem.colspan + this.gridState.remainingColumns;
    const validColspan = Math.min(newColspan, maxPossibleColspan);

    // Update ghost preview
    this.updateResizeGhost(validColspan);

    // Update grid overlay indicators
    this.updateGridOverlay(validColspan);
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

    // Calculate final colspan
    const columnsChange = Math.round(deltaX / columnWidth);
    const newColspan = Math.max(
      1,
      Math.min(this.startColspan + columnsChange, this.gridState.maxColumns)
    );

    // Validate and constrain colspan
    const maxPossibleColspan =
      this.currentItem.colspan + this.gridState.remainingColumns;
    const finalColspan = Math.min(newColspan, maxPossibleColspan);

    // Apply the resize if there's a change
    if (finalColspan !== this.currentItem.colspan) {
      try {
        this.gridState.updateItem(this.currentItem.id, {
          colspan: finalColspan,
        });
        this.domManager.updateGridItemElement(this.currentItem.id, {
          colspan: finalColspan,
        });

        // Emit grid state change event
        this.eventBus.emit(EVENTS.GRID_ITEM_UPDATED, {
          itemId: this.currentItem.id,
          oldColspan: this.startColspan,
          newColspan: finalColspan,
        });

        // Update grid status
        this.eventBus.emit(EVENTS.STATUS_UPDATE_NEEDED);

        console.log(
          `Resized item ${this.currentItem.id} from ${this.startColspan} to ${finalColspan} columns`
        );
      } catch (error) {
        console.warn("Resize failed:", error.message);
        // Could emit a failure event or show user feedback here
      }
    }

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
