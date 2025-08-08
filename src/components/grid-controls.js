/**
 * Grid Controls Component Module
 *
 * Manages grid control UI (no business logic, just UI updates and event emission)
 * @module GridControls
 */

import { CONSTANTS } from "../config/constants.js";
import { EVENTS } from "../core/event-bus.js";

/**
 * Grid management controls UI logic
 */
export class GridControls {
  constructor(eventBus) {
    this.eventBus = eventBus;

    // Get DOM elements
    this.addCellBtn = document.getElementById("add-cell-btn");
    this.clearAllBtn = document.getElementById("clear-all-btn");
    this.gridActionsContainer = document.querySelector(".grid-actions");

    this.validateElements();

    // Setup event listeners for state updates
    this.setupStateListeners();
  }

  /**
   * Validate that required DOM elements exist
   * @throws {Error} If required elements are missing
   */
  validateElements() {
    if (!this.addCellBtn) {
      throw new Error("Add Cell button not found in DOM");
    }
    if (!this.clearAllBtn) {
      throw new Error("Clear All button not found in DOM");
    }
  }

  /**
   * Setup listeners for state changes
   */
  setupStateListeners() {
    // Listen for grid state changes to update button states
    this.eventBus.on(EVENTS.GRID_STATE_CHANGED, () =>
      this.updateButtonStates()
    );
    this.eventBus.on(EVENTS.GRID_ITEM_ADDED, () => this.updateButtonStates());
    this.eventBus.on(EVENTS.GRID_ITEM_REMOVED, () => this.updateButtonStates());
    this.eventBus.on(EVENTS.GRID_ITEM_UPDATED, () => this.updateButtonStates());
    this.eventBus.on(EVENTS.GRID_CLEARED, () => this.updateButtonStates());
  }

  /**
   * Initialize the component (bind events to DOM)
   */
  init() {
    this.setupButtonContent();
    this.bindEvents();
    this.updateButtonStates();
  }

  /**
   * Bind event listeners to DOM elements
   */
  bindEvents() {
    // Add Cell button
    this.addCellBtn.addEventListener("click", () => {
      this.eventBus.emit(EVENTS.USER_ADD_CELL);
    });

    this.addCellBtn.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        this.eventBus.emit(EVENTS.USER_ADD_CELL);
      }
    });

    // Clear All button
    this.clearAllBtn.addEventListener("click", () => {
      this.eventBus.emit(EVENTS.USER_CLEAR_ALL);
    });

    this.clearAllBtn.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        this.eventBus.emit(EVENTS.USER_CLEAR_ALL);
      }
    });
  }

  /**
   * Update button states based on current grid state
   * This method gets called via events when state changes
   */
  updateButtonStates() {
    // Get current state from the global app (temporary until we have better state access)
    const gridState = window.gridApp?.modules?.gridState;
    const validator = window.gridApp?.modules?.validator;

    if (!gridState || !validator) {
      console.warn("GridControls: Cannot update button states - app not ready");

      // Set default states when app is not ready
      if (this.addCellBtn) {
        this.addCellBtn.disabled = false;
        this.addCellBtn.textContent = "Add Cell";
      }
      if (this.clearAllBtn) {
        this.clearAllBtn.disabled = true;
        this.clearAllBtn.textContent = "Clear All";
      }
      return;
    }

    this.updateAddCellButton(gridState, validator);
    this.updateClearAllButton(gridState);
  }

  /**
   * Update Add Cell button state and content
   */
  updateAddCellButton(gridState, validator) {
    if (!this.addCellBtn) return;

    const addColspan = validator.getAddCellColspan();
  const canAdd = addColspan >= CONSTANTS.MIN_COLSPAN;
  const isFull = gridState.remainingColumns === 0;

    // Update button state
    this.addCellBtn.disabled = !canAdd;

    // Update button text based on actual colspan that will be added
    const btnText = canAdd
      ? `Add Cell (${addColspan} col${addColspan > 1 ? "s" : ""})`
      : isFull
      ? "Grid Full"
      : "Insufficient space";

    // Update text while preserving icon
    const icon = this.addCellBtn.querySelector(".btn-icon");
    if (icon) {
      this.addCellBtn.innerHTML = "";
      this.addCellBtn.appendChild(icon);
      this.addCellBtn.appendChild(document.createTextNode(btnText));
    } else {
      this.addCellBtn.textContent = btnText;
    }

    // Update ARIA label
    const ariaLabel = canAdd
      ? `${CONSTANTS.ARIA_LABELS.ADD_CELL}. Will add ${addColspan} column cell`
      : isFull
      ? "Cannot add cell: grid is full"
      : `Cannot add cell: need at least ${CONSTANTS.MIN_COLSPAN} column${CONSTANTS.MIN_COLSPAN > 1 ? "s" : ""} free`;
    this.addCellBtn.setAttribute("aria-label", ariaLabel);

    // Update title attribute for hover tooltip
    this.addCellBtn.title = canAdd
      ? `Add a new grid cell spanning ${addColspan} column${addColspan > 1 ? "s" : ""}`
      : isFull
      ? "Cannot add cell: no remaining space in grid"
      : `Cannot add cell: at least ${CONSTANTS.MIN_COLSPAN} columns are required`;
  }

  /**
   * Update Clear All button state
   */
  updateClearAllButton(gridState) {
    if (!this.clearAllBtn) return;

    const hasItems = gridState.totalItems > 0;

    // Update button state
    this.clearAllBtn.disabled = !hasItems;

    // Update button text
    const btnText = hasItems
      ? `Clear All (${gridState.totalItems})`
      : "Clear All";

    // Update text while preserving icon
    const icon = this.clearAllBtn.querySelector(".btn-icon");
    if (icon) {
      this.clearAllBtn.innerHTML = "";
      this.clearAllBtn.appendChild(icon);
      this.clearAllBtn.appendChild(document.createTextNode(btnText));
    } else {
      this.clearAllBtn.textContent = btnText;
    }

    // Update ARIA label
    const ariaLabel = hasItems
      ? `${CONSTANTS.ARIA_LABELS.CLEAR_ALL}. Will remove ${gridState.totalItems} items`
      : "No items to clear";
    this.clearAllBtn.setAttribute("aria-label", ariaLabel);

    // Update title attribute
    this.clearAllBtn.title = hasItems
      ? `Remove all ${gridState.totalItems} items from the grid`
      : "No items to clear";
  }

  /**
   * Setup initial button content and icons
   */
  setupButtonContent() {
    // Ensure Add Cell button has proper structure
    if (this.addCellBtn && !this.addCellBtn.querySelector(".btn-icon")) {
      const currentText = this.addCellBtn.textContent;
      this.addCellBtn.innerHTML = `<span class="btn-icon">+</span>${currentText}`;
    }

    // Ensure Clear All button has proper structure
    if (this.clearAllBtn && !this.clearAllBtn.querySelector(".btn-icon")) {
      const currentText = this.clearAllBtn.textContent;
      this.clearAllBtn.innerHTML = `<span class="btn-icon">×</span>${currentText}`;
    }
  }

  /**
   * Get current button states for debugging
   * @returns {Object} Current button states
   */
  getButtonStates() {
    return {
      addCell: {
        disabled: this.addCellBtn?.disabled,
        text: this.addCellBtn?.textContent,
        ariaLabel: this.addCellBtn?.getAttribute("aria-label"),
      },
      clearAll: {
        disabled: this.clearAllBtn?.disabled,
        text: this.clearAllBtn?.textContent,
        ariaLabel: this.clearAllBtn?.getAttribute("aria-label"),
      },
    };
  }

  /**
   * Get stats for debugging
   * @returns {Object} Component stats
   */
  getStats() {
    return {
      ...this.getButtonStates(),
      hasEventListeners: {
        addCell: this.addCellBtn?._listeners !== undefined,
        clearAll: this.clearAllBtn?._listeners !== undefined,
      },
    };
  }

  /**
   * Reset component to default state
   */
  reset() {
    // Update button states
    this.updateButtonStates();
  }

  /**
   * Destroy component and cleanup
   */
  destroy() {
    // Clear event bus listeners
    // Note: EventBus handles cleanup automatically

    // Clear DOM references
    this.addCellBtn = null;
    this.clearAllBtn = null;
    this.gridActionsContainer = null;
    this.eventBus = null;
  }
}
