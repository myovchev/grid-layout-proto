/**
 * Event Handlers Module
 *
 * Handles all user interactions and events
 * @module EventHandlers
 */

import { CONSTANTS } from "../config/constants.js";

/**
 * Event handling logic class
 */
export class EventHandlers {
  constructor(gridState, validator, domManager, feedback, accessibility) {
    this.gridState = gridState;
    this.validator = validator;
    this.domManager = domManager;
    this.feedback = feedback;
    this.accessibility = accessibility;

    // DOM elements
    this.addCellBtn = document.getElementById("add-cell-btn");
    this.clearAllBtn = document.getElementById("clear-all-btn");
    this.sizeButtons = document.querySelectorAll(".size-btn");

    // Bind methods to maintain context
    this.handleAddCell = this.handleAddCell.bind(this);
    this.handleClearAll = this.handleClearAll.bind(this);
    this.handleScreenSizeChange = this.handleScreenSizeChange.bind(this);
    this.handleKeyPress = this.handleKeyPress.bind(this);
  }

  /**
   * Set up all event listeners
   */
  setupEventListeners() {
    try {
      // Grid management buttons
      if (this.addCellBtn) {
        this.addCellBtn.addEventListener("click", this.handleAddCell);
        this.addCellBtn.addEventListener("keydown", this.handleKeyPress);
      } else {
        console.error("Add Cell button not found!");
      }

      if (this.clearAllBtn) {
        this.clearAllBtn.addEventListener("click", this.handleClearAll);
        this.clearAllBtn.addEventListener("keydown", this.handleKeyPress);
      } else {
        console.error("Clear All button not found!");
      }

      // Screen size buttons
      this.sizeButtons.forEach((button) => {
        button.addEventListener("click", this.handleScreenSizeChange);
        button.addEventListener("keydown", this.handleKeyPress);
      });

      // Global keyboard shortcuts
      document.addEventListener(
        "keydown",
        this.handleGlobalKeyPress.bind(this)
      );

      // Grid item interactions
      document.addEventListener(
        "gridItemClicked",
        this.handleGridItemClick.bind(this)
      );

      // Grid item remove button interactions
      document.addEventListener(
        "gridItemRemoveClicked",
        this.handleGridItemRemove.bind(this)
      );

      console.log("Event listeners setup completed");
    } catch (error) {
      console.error("Error setting up event listeners:", error);
      throw error;
    }
  }

  /**
   * Handle adding a new cell with enhanced validation
   */
  handleAddCell() {
    const addColspan = this.validator.getAddCellColspan();

    if (addColspan === 0) {
      console.warn("Cannot add cell: No remaining columns");
      this.accessibility.announceToScreenReader(
        "Cannot add cell: grid is full"
      );
      return;
    }

    const validation = this.validator.validateAddition(addColspan);
    if (!validation.valid) {
      console.warn("Cannot add cell:", validation.message);
      this.accessibility.announceToScreenReader(
        `Cannot add cell: ${validation.message}`
      );
      return;
    }

    try {
      // Use the enhanced state management
      const newItem = this.gridState.addItem(addColspan);
      const element = this.domManager.createGridItemElement(newItem);

      // Animate the new element
      this.domManager.animateElementAddition(element);

      this.updateGridStatus();

      console.log(
        `Successfully added cell with ID: ${newItem.id}, colspan: ${newItem.colspan}`
      );

      this.accessibility.announceToScreenReader(
        `${CONSTANTS.SCREEN_READER.ITEM_ADDED}: ${newItem.colspan} column${
          newItem.colspan > 1 ? "s" : ""
        }`
      );
    } catch (error) {
      console.error("Error adding cell:", error.message);
      this.accessibility.announceToScreenReader(
        `Error adding cell: ${error.message}`
      );
    }
  }

  /**
   * Handle clearing all cells with enhanced state management
   */
  handleClearAll() {
    if (this.gridState.totalItems === 0) {
      console.warn("No cells to clear");
      this.accessibility.announceToScreenReader("No cells to clear");
      return;
    }

    try {
      // Use the app's clearAll method to ensure proper component updates
      if (window.gridApp && typeof window.gridApp.clearAll === "function") {
        const clearedCount = window.gridApp.clearAll();
        console.log(`Successfully cleared ${clearedCount} cells via app`);
      } else {
        // Fallback to direct clearing
        const clearedCount = this.gridState.clearAll();
        this.domManager.clearGrid();
        this.updateGridStatus();

        console.log(`Successfully cleared ${clearedCount} cells`);
        this.accessibility.announceToScreenReader(
          `${CONSTANTS.SCREEN_READER.GRID_CLEARED}: ${clearedCount} items`
        );
      }
    } catch (error) {
      console.error("Error clearing cells:", error.message);
      this.accessibility.announceToScreenReader(
        `Error clearing cells: ${error.message}`
      );
    }
  }

  /**
   * Handle screen size changes with validation
   * @param {Event} event - Click event from size button
   */
  handleScreenSizeChange(event) {
    const newSize = event.target.getAttribute("data-size");

    // Validate screen size change
    const validation = this.validator.validateScreenSizeChange(newSize);
    if (!validation.valid) {
      console.warn("Cannot change screen size:", validation.message);
      this.feedback.showErrorFeedback(event.target, "Invalid screen size!");
      this.accessibility.announceToScreenReader(
        `Cannot change screen size: ${validation.message}`
      );
      return;
    }

    // Store previous screen size for potential rollback
    const previousSize = this.gridState.currentScreenSize;
    this.gridState.currentScreenSize = newSize;

    try {
      // Validate that current grid state is still valid
      this.gridState.validateGridConstraints();

      // Remove active class from all buttons
      this.sizeButtons.forEach((btn) =>
        btn.classList.remove(CONSTANTS.CSS_CLASSES.ACTIVE)
      );

      // Add active class to clicked button
      event.target.classList.add(CONSTANTS.CSS_CLASSES.ACTIVE);

      // Update the display
      this.updateScreenSizeDisplay(newSize);

      // Don't show success feedback for screen size buttons - the active state change provides sufficient feedback
      // this.feedback.showSuccessFeedback(event.target);

      // Announce screen size change
      const screenSizeName = this.getScreenSizeName(newSize);
      this.accessibility.announceToScreenReader(
        `${CONSTANTS.SCREEN_READER.SCREEN_SIZE_CHANGED} ${screenSizeName}`
      );

      console.log(`Screen size changed to: ${newSize}`);
    } catch (error) {
      // Rollback on error
      this.gridState.currentScreenSize = previousSize;
      console.error("Error changing screen size:", error.message);
      this.feedback.showErrorFeedback(
        event.target,
        "Screen size change failed"
      );
      this.accessibility.announceToScreenReader(
        `Error changing screen size: ${error.message}`
      );
    }
  }

  /**
   * Handle keyboard navigation
   * @param {KeyboardEvent} event - Keyboard event
   */
  handleKeyPress(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.target.click();
    }
  }

  /**
   * Handle global keyboard shortcuts
   * @param {KeyboardEvent} event - Keyboard event
   */
  handleGlobalKeyPress(event) {
    // Check for modifier keys to avoid conflicts
    if (event.ctrlKey || event.altKey || event.metaKey) {
      return;
    }

    switch (event.key) {
      case "a":
      case "A":
        if (
          event.target.tagName !== "INPUT" &&
          event.target.tagName !== "TEXTAREA"
        ) {
          event.preventDefault();
          this.handleAddCell();
        }
        break;
      case "c":
      case "C":
        if (
          event.target.tagName !== "INPUT" &&
          event.target.tagName !== "TEXTAREA"
        ) {
          event.preventDefault();
          this.handleClearAll();
        }
        break;
      case "1":
      case "2":
      case "3":
      case "4":
        if (
          event.target.tagName !== "INPUT" &&
          event.target.tagName !== "TEXTAREA"
        ) {
          event.preventDefault();
          this.handleScreenSizeShortcut(event.key);
        }
        break;
    }
  }

  /**
   * Handle screen size keyboard shortcuts
   * @param {string} key - Pressed key
   */
  handleScreenSizeShortcut(key) {
    const sizeMap = {
      1: "desktop",
      2: "small-desktop",
      3: "tablet",
      4: "mobile",
    };

    const targetSize = sizeMap[key];
    if (targetSize) {
      const targetButton = document.querySelector(
        `[data-size="${targetSize}"]`
      );
      if (targetButton) {
        targetButton.click();
      }
    }
  }

  /**
   * Handle grid item click events
   * @param {CustomEvent} event - Custom grid item click event
   */
  handleGridItemClick(event) {
    const { item, element } = event.detail;

    // Could implement item-specific actions here
    console.log(`Grid item interaction:`, { item, element });

    // Example: Show item details or enable editing
    this.showItemDetails(item);
  }

  /**
   * Handle grid item remove button click
   * @param {CustomEvent} event - Custom grid item remove event
   */
  handleGridItemRemove(event) {
    const { item, element } = event.detail;

    console.log(`Removing grid item:`, { item, element });

    try {
      // Use the app's removeItem method to ensure proper component updates
      if (window.gridApp && typeof window.gridApp.removeItem === "function") {
        const success = window.gridApp.removeItem(item.id);
        if (success) {
          // Removed success feedback for immediate response
          console.log(`Successfully removed item via app:`, item);
        } else {
          throw new Error("Failed to remove item via app");
        }
      } else {
        // Fallback to direct removal
        const removedItem = this.gridState.removeItem(item.id);
        this.domManager.removeGridItemElement(item.id);
        this.updateGridStatus();

        this.accessibility.announceToScreenReader(
          `Grid item ${item.internalId} removed`
        );

        console.log(`Successfully removed item:`, removedItem);
      }
    } catch (error) {
      console.error("Error removing item:", error);
      this.feedback.showErrorFeedback(element, "Failed to remove item");
      this.accessibility.announceToScreenReader("Failed to remove item");
    }
  }

  /**
   * Show details for a specific item (placeholder for future functionality)
   * @param {Object} item - Grid item object
   */
  showItemDetails(item) {
    // This could be expanded to show a modal with item details
    // or enable in-place editing
    console.log(`Item details:`, item);
  }

  /**
   * Update grid status display
   */
  updateGridStatus() {
    const stats = {
      usedColumns: this.gridState.usedColumns,
      remainingColumns: this.gridState.remainingColumns,
      totalColumns: this.gridState.maxColumns,
      totalItems: this.gridState.totalItems,
    };

    this.domManager.updateGridStatus(stats);
  }

  /**
   * Update screen size display
   * @param {string} screenSize - New screen size
   */
  updateScreenSizeDisplay(screenSize) {
    const config = this.getScreenSizeConfig(screenSize);
    this.domManager.updateScreenSizeDisplay(screenSize, config);
  }

  /**
   * Get screen size configuration (placeholder - should come from config)
   * @param {string} screenSize - Screen size key
   * @returns {Object} Screen size configuration
   */
  getScreenSizeConfig(screenSize) {
    // This would normally come from the screen sizes configuration
    const configs = {
      desktop: { label: "Desktop", name: "Desktop" },
      "small-desktop": {
        label: "Small Desktop (1200px)",
        name: "Small Desktop",
      },
      tablet: { label: "Tablet (1000px)", name: "Tablet" },
      mobile: { label: "Mobile (480px)", name: "Mobile" },
    };
    return configs[screenSize] || configs.desktop;
  }

  /**
   * Get friendly screen size name
   * @param {string} screenSize - Screen size key
   * @returns {string} Friendly name
   */
  getScreenSizeName(screenSize) {
    return this.getScreenSizeConfig(screenSize).name;
  }

  /**
   * Cleanup event listeners
   */
  cleanup() {
    if (this.addCellBtn) {
      this.addCellBtn.removeEventListener("click", this.handleAddCell);
      this.addCellBtn.removeEventListener("keydown", this.handleKeyPress);
    }

    if (this.clearAllBtn) {
      this.clearAllBtn.removeEventListener("click", this.handleClearAll);
      this.clearAllBtn.removeEventListener("keydown", this.handleKeyPress);
    }

    this.sizeButtons.forEach((button) => {
      button.removeEventListener("click", this.handleScreenSizeChange);
      button.removeEventListener("keydown", this.handleKeyPress);
    });

    document.removeEventListener("keydown", this.handleGlobalKeyPress);
    document.removeEventListener("gridItemClicked", this.handleGridItemClick);
    document.removeEventListener(
      "gridItemRemoveClicked",
      this.handleGridItemRemove
    );
  }
}
