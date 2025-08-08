/**
 * Grid Item Resize Controls Component
 *
 * Provides UI controls for resizing grid items with buttons and input fields
 * @module GridItemResizeControls
 */

import { EVENTS } from "../core/event-bus.js";
import { CONSTANTS } from "../config/constants.js";

/**
 * Grid Item Resize Controls Class
 */
export class GridItemResizeControls {
  constructor(eventBus, gridState) {
    this.eventBus = eventBus;
    this.gridState = gridState;
    this.activeControls = new Map(); // Track active resize controls per item

    this.setupEventListeners();
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    this.eventBus.on(EVENTS.GRID_ITEM_ADDED, (data) => {
      this.addResizeControls(data.item);
    });

    this.eventBus.on(EVENTS.GRID_ITEM_REMOVED, (data) => {
      this.removeResizeControls(data.itemId);
    });
  }

  /**
   * Add resize controls to a grid item
   * @param {Object} item - Grid item object
   */
  addResizeControls(item) {
    const element = document.querySelector(`[data-id="${item.id}"]`);
    if (!element) {
      console.warn(
        "Cannot add resize controls: element not found for item",
        item.id
      );
      return;
    }

    // Create resize controls container
    const controlsContainer = document.createElement("div");
    controlsContainer.className = "item-resize-controls";
    controlsContainer.innerHTML = this.createControlsHTML(item);

    // Append to item
    element.appendChild(controlsContainer);

    // Add event listeners
    this.attachControlsEventListeners(controlsContainer, item);

    // Store reference
    this.activeControls.set(item.id, controlsContainer);
  }

  /**
   * Remove resize controls from a grid item
   * @param {string} itemId - Item ID
   */
  removeResizeControls(itemId) {
    const controls = this.activeControls.get(itemId);
    if (controls) {
      controls.remove();
      this.activeControls.delete(itemId);
    }
  }

  /**
   * Create HTML for resize controls
   * @param {Object} item - Grid item object
   * @returns {string} HTML string
   */
  createControlsHTML(item) {
    return `
      <div class="resize-controls-panel" style="display: none;">
        <div class="resize-controls-header">
          <span class="resize-label">Resize</span>
          <button class="resize-close-btn" aria-label="Close resize controls">×</button>
        </div>
        <div class="resize-controls-body">
          <div class="resize-input-group">
            <div class="resize-input-controls">
              <button class="resize-btn resize-decrease" data-action="decrease" aria-label="Decrease columns">−</button>
              <span class="resize-value-display" id="colspan-display-${item.id}">${item.colspan}</span>
              <button class="resize-btn resize-increase" data-action="increase" aria-label="Increase columns">+</button>
              <input 
                type="hidden" 
                id="colspan-input-${item.id}"
                class="resize-input" 
                value="${item.colspan}" 
                min="${CONSTANTS.MIN_COLSPAN}" 
                max="${this.gridState.maxColumns}"
              >
            </div>
          </div>
        </div>
      </div>
      <button class="item-resize-toggle-btn" aria-label="Show resize controls" title="Resize options">
        ⚏
      </button>
    `;
  }

  /**
   * Attach event listeners to resize controls
   * @param {HTMLElement} controlsContainer - Controls container element
   * @param {Object} item - Grid item object
   */
  attachControlsEventListeners(controlsContainer, item) {
    const panel = controlsContainer.querySelector(".resize-controls-panel");
    const toggleBtn = controlsContainer.querySelector(
      ".item-resize-toggle-btn"
    );
    const closeBtn = controlsContainer.querySelector(".resize-close-btn");
    const input = controlsContainer.querySelector(".resize-input");
    const valueDisplay = controlsContainer.querySelector(
      ".resize-value-display"
    );
    const decreaseBtn = controlsContainer.querySelector(".resize-decrease");
    const increaseBtn = controlsContainer.querySelector(".resize-increase");

    // Toggle controls visibility
    toggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.toggleControls(panel, item);
    });

    // Close controls
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.hideControls(panel);
    });

    // Decrease/increase buttons with immediate apply
    decreaseBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const currentValue = parseInt(input.value);
      const newValue = Math.max(1, currentValue - 1);
      if (newValue !== currentValue) {
        input.value = newValue;
        valueDisplay.textContent = newValue;
        this.applyResize(item, newValue);
      }
    });

    increaseBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const currentValue = parseInt(input.value);
      const maxAllowed = item.colspan + this.gridState.remainingColumns;
      const newValue = Math.min(maxAllowed, currentValue + 1);
      if (newValue !== currentValue) {
        input.value = newValue;
        valueDisplay.textContent = newValue;
        this.applyResize(item, newValue);
      }
    });

    // Prevent panel clicks from bubbling
    panel.addEventListener("click", (e) => {
      e.stopPropagation();
    });
  }

  /**
   * Toggle controls panel visibility
   * @param {HTMLElement} panel - Controls panel element
   * @param {Object} item - Grid item object
   */
  toggleControls(panel, item) {
    const isVisible = panel.style.display !== "none";

    // Hide all other panels first
    this.hideAllControls();

    if (!isVisible) {
      this.showControls(panel, item);
    }
  }

  /**
   * Show controls panel
   * @param {HTMLElement} panel - Controls panel element
   * @param {Object} item - Grid item object
   */
  showControls(panel, item) {
    panel.style.display = "block";

    // Update the value display
    const valueDisplay = panel.querySelector(".resize-value-display");
    const hiddenInput = panel.querySelector(".resize-input");
    if (valueDisplay && hiddenInput) {
      valueDisplay.textContent = item.colspan;
      hiddenInput.value = item.colspan;
    }
  }

  /**
   * Hide controls panel
   * @param {HTMLElement} panel - Controls panel element
   */
  hideControls(panel) {
    panel.style.display = "none";
  }

  /**
   * Hide all open controls panels
   */
  hideAllControls() {
    this.activeControls.forEach((controls) => {
      const panel = controls.querySelector(".resize-controls-panel");
      this.hideControls(panel);
    });
  }

  /**
   * Apply resize to item
   * @param {Object} item - Grid item object
   * @param {number} newColspan - New column span value
   */
  applyResize(item, newColspan) {
  if (isNaN(newColspan) || newColspan < CONSTANTS.MIN_COLSPAN) {
      console.warn("Invalid colspan value:", newColspan);
      return;
    }

    const maxAllowed = item.colspan + this.gridState.remainingColumns;
    const finalColspan = Math.min(newColspan, maxAllowed);

    if (finalColspan === item.colspan) {
      // No change needed, but keep modal open
      return;
    }

    try {
      // Emit resize event through event bus
      this.eventBus.emit(EVENTS.USER_RESIZE_END, {
        itemId: item.id,
        newColspan: finalColspan,
        oldColspan: item.colspan,
      });

      // Keep modal open - don't auto-close after resize
      console.log(
        `Applied resize via controls: ${item.colspan} -> ${finalColspan} columns`
      );
    } catch (error) {
      console.warn("Resize failed:", error.message);
      // Could show error feedback here
    }
  }

  /**
   * Update controls for an item (when item changes)
   * @param {string} itemId - Item ID
   * @param {Object} newProperties - Updated item properties
   */
  updateControls(itemId, newProperties) {
    const controls = this.activeControls.get(itemId);
    if (!controls) return;

    const panel = controls.querySelector(".resize-controls-panel");
    const input = controls.querySelector(".resize-input");
    const valueDisplay = controls.querySelector(".resize-value-display");

    if (newProperties.colspan !== undefined && input) {
      input.value = newProperties.colspan;

      // Update value display if panel is visible
      if (panel.style.display !== "none" && valueDisplay) {
        valueDisplay.textContent = newProperties.colspan;
      }
    }
  }

  /**
   * Clean up all controls
   */
  destroy() {
    this.activeControls.forEach((controls) => {
      controls.remove();
    });
    this.activeControls.clear();
  }
}
