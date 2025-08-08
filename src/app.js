/**
 * CSS Grid Prototype - Main Application Entry Point
 *
 * Centralized application controller with event-driven architecture
 * @module GridPrototypeApp
 */

// Import configuration
import { gridConfig } from "./config/grid-config.js";
import { screenSizes } from "./config/screen-sizes.js";
import { CONSTANTS } from "./config/constants.js";

// Import core modules
import { GridState } from "./core/grid-state.js";
import { GridValidator } from "./core/grid-validator.js";
import { GridUtils } from "./core/grid-utils.js";
import { EventBus, EVENTS } from "./core/event-bus.js";

// Import UI modules
import { DOMManager } from "./ui/dom-manager.js";
import { Feedback } from "./ui/feedback.js";
import { Accessibility } from "./ui/accessibility.js";
import { GridResizeHandler } from "./ui/resize-handler.js";
import { GridDragDropHandler } from "./ui/drag-drop-handler.js";

// Import component modules
import { GridControls } from "./components/grid-controls.js";
import { ScreenSizeControls } from "./components/screen-size-controls.js";
import { GridStatus } from "./components/grid-status.js";
import { GridItemResizeControls } from "./components/resize-controls.js";

/**
 * Main Grid Prototype Application Class
 *
 * Centralized controller that handles all business logic and coordinates components
 */
export class GridPrototypeApp {
  constructor() {
    this.isInitialized = false;
    this.components = {};
    this.modules = {};

    // Initialize event bus first
    this.eventBus = new EventBus();

    // Initialize core modules
    this.initializeCore();

    // Initialize UI modules
    this.initializeUI();

    // Initialize components
    this.initializeComponents();

    // Setup event listeners for business logic
    this.setupBusinessLogicEvents();

    // Setup global error handling
    this.setupErrorHandling();
  }

  /**
   * Initialize core modules
   */
  initializeCore() {
    try {
      // Validate grid configuration
      if (!gridConfig.isValid()) {
        throw new Error(
          `Invalid grid configuration: totalColumns must be positive and even. Current value: ${gridConfig.totalColumns}`
        );
      }

      // Initialize core modules
      this.modules.gridState = new GridState();
      this.modules.validator = new GridValidator(this.modules.gridState);
      this.modules.utils = GridUtils;

      console.log("Core modules initialized successfully");
    } catch (error) {
      console.error("Error initializing core modules:", error);
      throw error;
    }
  }

  /**
   * Initialize UI modules
   */
  initializeUI() {
    try {
      this.modules.domManager = new DOMManager(this.eventBus);
      this.modules.feedback = Feedback;
      this.modules.accessibility = Accessibility;

      // Initialize resize handler (requires gridState and domManager)
      this.modules.resizeHandler = new GridResizeHandler(
        this.eventBus,
        this.modules.gridState,
        this.modules.domManager
      );

      // Initialize drag & drop handler
      this.modules.dragDropHandler = new GridDragDropHandler(
        this.eventBus,
        this.modules.gridState,
        this.modules.domManager,
        this.modules.validator
      );

      // Initialize accessibility features
      this.modules.accessibility.init();

      console.log("UI modules initialized successfully");
    } catch (error) {
      console.error("Error initializing UI modules:", error);
      throw error;
    }
  }

  /**
   * Initialize component modules
   */
  initializeComponents() {
    try {
      // Initialize component controllers with event bus
      this.components.gridControls = new GridControls(this.eventBus);

      this.components.screenControls = new ScreenSizeControls(this.eventBus);

      this.components.gridStatus = new GridStatus(
        this.modules.gridState,
        this.modules.domManager
      );

      this.components.resizeControls = new GridItemResizeControls(
        this.eventBus,
        this.modules.gridState
      );

      console.log("Component modules initialized successfully");
    } catch (error) {
      console.error("Error initializing component modules:", error);
      throw error;
    }
  }

  /**
   * Setup event listeners for business logic
   * This is where all the main application logic lives
   */
  setupBusinessLogicEvents() {
    // Handle user actions
    this.eventBus.on(EVENTS.USER_ADD_CELL, () => this.handleAddCell());
    this.eventBus.on(EVENTS.USER_CLEAR_ALL, () => this.handleClearAll());
    this.eventBus.on(EVENTS.USER_REMOVE_ITEM, (data) =>
      this.handleRemoveItem(data.itemId)
    );
    this.eventBus.on(EVENTS.USER_CHANGE_SCREEN_SIZE, (data) =>
      this.handleScreenSizeChange(data.newSize)
    );
    this.eventBus.on(EVENTS.USER_RESIZE_END, (data) =>
      this.handleResizeItem(data.itemId, data.newColspan)
    );

    // Movement
    this.eventBus.on(EVENTS.USER_DRAG_END, (data) =>
      this.handleMoveItem(data.itemId, data.targetStart, data.targetRow, data.preview)
    );

  // Rows management
  this.eventBus.on(EVENTS.USER_ADD_ROW, () => this.handleAddRow());

    // Handle state changes to update UI
    this.eventBus.on(EVENTS.GRID_STATE_CHANGED, () =>
      this.updateAllComponents()
    );
    this.eventBus.on(EVENTS.GRID_ITEM_UPDATED, () =>
      this.updateAllComponents()
    );

    // Setup global keyboard shortcuts
    this.setupGlobalKeyboardShortcuts();

    console.log("Business logic event handlers setup completed");
  }

  /**
   * Setup global keyboard shortcuts
   */
  setupGlobalKeyboardShortcuts() {
    document.addEventListener("keydown", (event) => {
      // Check for modifier keys to avoid conflicts
      if (event.ctrlKey || event.altKey || event.metaKey) {
        return;
      }

      // Only handle if not in input fields
      if (
        event.target.tagName === "INPUT" ||
        event.target.tagName === "TEXTAREA"
      ) {
        return;
      }

      switch (event.key) {
        case "a":
        case "A":
          event.preventDefault();
          this.eventBus.emit(EVENTS.USER_ADD_CELL);
          break;
        case "c":
        case "C":
          event.preventDefault();
          this.eventBus.emit(EVENTS.USER_CLEAR_ALL);
          break;
      }
    });
  }

  /**
   * Initialize the complete application
   */
  init() {
    if (this.isInitialized) {
      console.warn("Application already initialized");
      return;
    }

    try {
      // Bind components to DOM and setup their event listeners
      this.components.gridControls.init();
      this.components.screenControls.init();

      // Initialize grid state
      this.modules.gridState.currentScreenSize = CONSTANTS.DEFAULT_SCREEN_SIZE;

      // Set CSS variables for total columns on the container
      const gridContainer = document.getElementById("grid-container");
      if (gridContainer) {
        const cols = String(gridConfig.totalColumns);
        gridContainer.style.setProperty("--grid-columns", cols);
  // Set initial rows
  gridContainer.style.setProperty("--grid-rows", String(this.modules.gridState.totalRows));
      }

      // Update initial status
      this.components.gridStatus.update();
  // Reflect rows CSS var
  this.modules.domManager.updateGridRows(this.modules.gridState.totalRows);

      // Show empty message if grid starts with no items
      if (this.modules.gridState.totalItems === 0) {
        this.modules.domManager.showEmptyMessage();
      }

      // Set initial screen size
      const preview = document.getElementById("preview");
      if (preview) {
        preview.className = `preview ${CONSTANTS.DEFAULT_SCREEN_SIZE}`;
      }

      // Add debug helper in development
      this.setupDebugHelper();

      // Mark as initialized
      this.isInitialized = true;

      // Emit initialization complete event
      this.eventBus.emit(EVENTS.GRID_STATE_CHANGED);

      console.log("Grid Prototype Application initialized successfully");
      console.log("Grid configuration:", gridConfig);
      console.log("Initial grid state:", this.modules.gridState.exportState());

      // Announce successful initialization
      this.modules.accessibility.announceToScreenReader(
        "Grid prototype application loaded and ready"
      );
    } catch (error) {
      console.error("Error during application initialization:", error.message);
      this.modules.accessibility?.announceToScreenReader(
        "Grid application failed to load. Please refresh the page."
      );
      throw error;
    }
  }

  /**
   * Setup global error handling
   */
  setupErrorHandling() {
    // Add global error handler for state management
    window.addEventListener("error", (event) => {
      if (event.error && event.error.message.includes("grid")) {
        console.error("Grid state error detected:", event.error.message);
        this.modules.accessibility?.announceToScreenReader(
          "Grid error detected. Please refresh the page."
        );
      }
    });

    // Handle unhandled promise rejections
    window.addEventListener("unhandledrejection", (event) => {
      console.error("Unhandled promise rejection in grid app:", event.reason);
    });
  }

  /**
   * Setup debug helper for development
   */
  setupDebugHelper() {
    if (
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1" ||
      window.location.protocol === "file:"
    ) {
      window.debugGrid = {
        app: this,
        eventBus: this.eventBus,
        state: this.modules.gridState,
        config: gridConfig,
        validator: this.modules.validator,
        utils: this.modules.utils,
        components: this.components,
        modules: this.modules,
        events: EVENTS,
        // Utility methods
        export: () => this.modules.gridState.exportState(),
        import: (state) => this.modules.gridState.importState(state),
        log: () => console.table(this.modules.gridState.items),
        stats: () =>
          this.modules.utils.getGridStatistics(this.modules.gridState.items),
        reset: () => this.reset(),
        // Event system helpers
        emit: (event, data) => this.eventBus.emit(event, data),
        eventStats: () => this.eventBus.getDebugInfo(),
        // Actions
        addCell: () => this.eventBus.emit(EVENTS.USER_ADD_CELL),
        clearAll: () => this.eventBus.emit(EVENTS.USER_CLEAR_ALL),
        // Component stats
        componentStats: () => ({
          gridControls: this.components.gridControls.getStats(),
          screenControls: this.components.screenControls.getStats(),
          gridStatus: this.components.gridStatus.getStats(),
        }),
      };
      console.log("Debug helper available: window.debugGrid");
      console.log("Available debug methods:", Object.keys(window.debugGrid));
    }
  }

  /**
   * Handle adding a new cell
   */
  handleAddCell() {
    try {
      const optimalColspan = this.modules.validator.getAddCellColspan();

      if (optimalColspan === 0) {
        console.warn("Cannot add cell: No remaining columns");
        this.modules.feedback.showErrorFeedback(
          document.getElementById("add-cell-btn"),
          "No space remaining!"
        );
        this.modules.accessibility.announceToScreenReader(
          "Cannot add cell: grid is full"
        );
        return;
      }

      const validation =
        this.modules.validator.validateAddition(optimalColspan);
      if (!validation.valid) {
        console.warn("Cannot add cell:", validation.message);
        this.modules.feedback.showErrorFeedback(
          document.getElementById("add-cell-btn"),
          validation.message
        );
        this.modules.accessibility.announceToScreenReader(
          `Cannot add cell: ${validation.message}`
        );
        return;
      }

      // Add the item to state
      const newItem = this.modules.gridState.addItem(optimalColspan);

      // Create DOM element
      const element = this.modules.domManager.createGridItemElement(newItem);
      this.modules.domManager.animateElementAddition(element);
  // Ensure CSS vars reflect placement
  element.style.setProperty("--span", newItem.colspan);
  if (newItem.start != null) element.style.setProperty("--colstart", newItem.start);
  if (typeof newItem.order === "number") element.style.setProperty("--order", newItem.order);

      // Emit events for other parts of the app to react
      this.eventBus.emit(EVENTS.GRID_ITEM_ADDED, { item: newItem, element });
      this.eventBus.emit(EVENTS.GRID_STATE_CHANGED);
  // Keep --order in sync for all items
  this.modules.domManager.syncItemOrders(this.modules.gridState.items);

      this.modules.accessibility.announceToScreenReader(
        `${CONSTANTS.SCREEN_READER.ITEM_ADDED}: ${newItem.colspan} column${
          newItem.colspan > 1 ? "s" : ""
        }`
      );

      console.log(
        `Successfully added cell with ID: ${newItem.id}, colspan: ${newItem.colspan}`
      );
    } catch (error) {
      console.error("Error adding cell:", error.message);
      this.modules.accessibility.announceToScreenReader(
        `Error adding cell: ${error.message}`
      );
    }
  }

  /**
   * Handle adding a new row
   */
  handleAddRow() {
    const newTotal = this.modules.gridState.addRow();
    this.modules.domManager.updateGridRows(newTotal);
    this.eventBus.emit(EVENTS.GRID_ROWS_CHANGED, { totalRows: newTotal });
    this.eventBus.emit(EVENTS.GRID_ROW_ADDED, { row: newTotal });
    this.modules.accessibility.announceToScreenReader(
      `Grid row ${newTotal} added`
    );
    // Update UI components for status
    this.updateAllComponents();
  }

  /**
   * Handle clearing all cells
   */
  handleClearAll() {
    try {
  const hadItems = this.modules.gridState.totalItems > 0;
  const hadExtraRows = (this.modules.gridState.totalRows || 1) > 1;
  const clearedCount = this.modules.gridState.clearAll();
      this.modules.domManager.clearGrid();

      // Reset rows to 1 after clearing all items
      this.modules.gridState.totalRows = 1;
      this.modules.domManager.updateGridRows(1);

      // Emit events
      this.eventBus.emit(EVENTS.GRID_CLEARED, { clearedCount });
      this.eventBus.emit(EVENTS.GRID_ROWS_CHANGED, { totalRows: 1 });
      this.eventBus.emit(EVENTS.GRID_STATE_CHANGED);

      if (hadItems) {
        this.modules.accessibility.announceToScreenReader(
          `${CONSTANTS.SCREEN_READER.GRID_CLEARED}: ${clearedCount} items`
        );
      }
      if (hadExtraRows || !hadItems) {
        this.modules.accessibility.announceToScreenReader(`Grid rows reset to 1`);
      }

      console.log(`Successfully cleared ${clearedCount} cells`);
  } catch (error) {
      console.error("Error clearing cells:", error.message);
      this.modules.accessibility.announceToScreenReader(
        `Error clearing cells: ${error.message}`
      );
    }
  }

  /**
   * Handle removing a specific item
   * @param {string} itemId - ID of item to remove
   */
  handleRemoveItem(itemId) {
    try {
      const removedItem = this.modules.gridState.removeItem(itemId);
      this.modules.domManager.removeGridItemElement(itemId);
  // Re-sync orders after removal
  this.modules.domManager.syncItemOrders(this.modules.gridState.items);

      // Emit events
      this.eventBus.emit(EVENTS.GRID_ITEM_REMOVED, { item: removedItem });
      this.eventBus.emit(EVENTS.GRID_STATE_CHANGED);

      this.modules.accessibility.announceToScreenReader(
        `Grid item ${removedItem.internalId} removed`
      );
      console.log("Successfully removed item:", removedItem);
    } catch (error) {
      console.error("Error removing item:", error);
      this.modules.feedback.showErrorFeedback(
        document.querySelector(`[data-item-id="${itemId}"]`),
        "Failed to remove item"
      );
      this.modules.accessibility.announceToScreenReader(
        "Failed to remove item"
      );
    }
  }

  /**
   * Handle resizing a specific item
   * @param {string} itemId - ID of item to resize
   * @param {number} newColspan - New column span value
   */
  handleResizeItem(itemId, newColspan) {
    try {
      const item = this.modules.gridState.getItem(itemId);
      if (!item) {
        throw new Error(`Item ${itemId} not found`);
      }

      const oldColspan = item.colspan;

      // Validate the resize
      const columnDifference = newColspan - oldColspan;
      if (
        columnDifference > 0 &&
        columnDifference > this.modules.gridState.remainingColumns
      ) {
        throw new Error("Not enough space to resize item");
      }

      // Update the item in state
      this.modules.gridState.updateItem(itemId, { colspan: newColspan });

      // Update DOM element
      this.modules.domManager.updateGridItemElement(itemId, {
        colspan: newColspan,
      });
  // Resizing may reorder by start; sync orders
  this.modules.domManager.syncItemOrders(this.modules.gridState.items);

      // Update resize controls if they exist
      if (this.components.resizeControls) {
        this.components.resizeControls.updateControls(itemId, {
          colspan: newColspan,
        });
      }

      // Emit events
      this.eventBus.emit(EVENTS.GRID_ITEM_UPDATED, {
        itemId,
        oldColspan,
        newColspan,
      });
      this.eventBus.emit(EVENTS.GRID_STATE_CHANGED);

      this.modules.accessibility.announceToScreenReader(
        `Grid item ${item.internalId} resized from ${oldColspan} to ${newColspan} columns`
      );

      console.log(
        `Successfully resized item ${itemId} from ${oldColspan} to ${newColspan} columns`
      );
    } catch (error) {
      console.error("Error resizing item:", error.message);
      this.modules.feedback.showErrorFeedback(
        document.querySelector(`[data-id="${itemId}"]`),
        "Failed to resize item"
      );
      this.modules.accessibility.announceToScreenReader(
        `Failed to resize item: ${error.message}`
      );
    }
  }

  /**
   * Handle moving an item to a new start line
   */
  handleMoveItem(itemId, targetStart, targetRow, previewFromDrag) {
    try {
  // Prefer 2D preview from drag phase if provided; otherwise compute fresh
  const preview = (previewFromDrag && previewFromDrag.valid)
    ? previewFromDrag
    : (typeof this.modules.validator.previewMove2D === "function" && typeof targetRow === "number")
      ? this.modules.validator.previewMove2D(itemId, targetRow, targetStart)
      : this.modules.validator.previewMove(itemId, targetStart);
  if (!preview.valid) {
  // Invalid drop: do nothing (no DOM/state mutation, no events)
        return;
      }
  const mode = preview.mode || "absolute";
  const effectiveStart = preview.finalStart ?? targetStart;
  const effectiveRow = preview.finalRow ?? targetRow;
  // If targetRow provided or preview specifies a row, attempt cross-row move; otherwise, horizontal only
  let result;
  if (typeof effectiveRow === "number" && effectiveRow >= 1) {
        result = this.modules.gridState.moveItemToPosition(itemId, effectiveRow, effectiveStart, mode);
      } else {
        result = this.modules.gridState.moveItemToStart(itemId, effectiveStart, mode);
      }
  if (!result.moved) return; // No-op if nothing changed
      const item = this.modules.gridState.getItem(itemId);
      // Update DOM for all changed items
      const changeList = result.changes || [];
      if (changeList.length) {
        changeList.forEach((ch) => {
          this.modules.domManager.updateGridItemElement(ch.id, { start: ch.start, colspan: ch.colspan, rowstart: ch.rowstart, rowspan: ch.rowspan });
        });
      } else {
        // Fallback: at least update the moved item
        this.modules.domManager.updateGridItemElement(itemId, {
          start: item.start,
          colspan: item.colspan,
          rowstart: item.rowstart,
          rowspan: item.rowspan,
        });
      }
      // Moving reorders items; sync orders for all
      this.modules.domManager.syncItemOrders(this.modules.gridState.items);
      this.eventBus.emit(EVENTS.GRID_ITEM_MOVED, {
        itemId,
        oldStart: result.old.start,
        newStart: item.start,
        reflowed: result.reflowed,
      });
  this.eventBus.emit(EVENTS.GRID_LAYOUT_CHANGED, { reason: "move", changes: result.changes || [] });
      this.eventBus.emit(EVENTS.GRID_STATE_CHANGED);
      this.modules.accessibility.announceToScreenReader(
        `Grid item moved to start line ${item.start}`
      );
    } catch (error) {
      console.error("Error moving item:", error.message);
      this.modules.feedback.showErrorFeedback(
        document.querySelector(`[data-id="${itemId}"]`),
        "Failed to move item"
      );
    }
  }

  /**
   * Handle screen size changes
   * @param {string} newSize - New screen size
   */
  handleScreenSizeChange(newSize) {
    try {
      const validation =
        this.modules.validator.validateScreenSizeChange(newSize);
      if (!validation.valid) {
        console.warn("Cannot change screen size:", validation.message);
        this.modules.feedback.showErrorFeedback(
          document.querySelector(`[data-size="${newSize}"]`),
          "Invalid screen size!"
        );
        this.modules.accessibility.announceToScreenReader(
          `Cannot change screen size: ${validation.message}`
        );
        return;
      }

      const previousSize = this.modules.gridState.currentScreenSize;
      this.modules.gridState.currentScreenSize = newSize;

      try {
        // Validate that current grid state is still valid
        this.modules.gridState.validateGridConstraints();

        // Update display
        this.modules.domManager.updateScreenSizeDisplay(
          newSize,
          screenSizes[newSize]
        );

        // Emit events
        this.eventBus.emit(EVENTS.SCREEN_SIZE_CHANGED, {
          newSize,
          previousSize,
          config: screenSizes[newSize],
        });

        // Removed success feedback for immediate response
        this.modules.accessibility.announceToScreenReader(
          `${CONSTANTS.SCREEN_READER.SCREEN_SIZE_CHANGED} ${screenSizes[newSize].name}`
        );

        console.log(`Screen size changed to: ${newSize}`);
      } catch (error) {
        // Rollback on error
        this.modules.gridState.currentScreenSize = previousSize;
        throw error;
      }
    } catch (error) {
      console.error("Error changing screen size:", error.message);
      this.modules.feedback.showErrorFeedback(
        document.querySelector(`[data-size="${newSize}"]`),
        "Screen size change failed"
      );
      this.modules.accessibility.announceToScreenReader(
        `Error changing screen size: ${error.message}`
      );
    }
  }

  /**
   * Update all components with current state
   */
  updateAllComponents() {
    this.components.gridControls.updateButtonStates();
    this.components.gridStatus.update();
  }

  /**
   * Get current application state
   * @returns {Object} Current application state
   */
  getState() {
    return {
      gridState: this.modules.gridState.exportState(),
      screenSize: this.modules.gridState.currentScreenSize,
      components: {
        gridControls: this.components.gridControls.getStats(),
        screenControls: this.components.screenControls.getStats(),
        gridStatus: this.components.gridStatus.getStats(),
      },
      isInitialized: this.isInitialized,
    };
  }

  /**
   * Reset application to initial state
   */
  reset() {
    try {
      this.eventBus.emit(EVENTS.USER_CLEAR_ALL);
      this.eventBus.emit(EVENTS.USER_CHANGE_SCREEN_SIZE, {
        newSize: CONSTANTS.DEFAULT_SCREEN_SIZE,
      });

      // Reset all components
      this.components.gridControls.reset();
      this.components.screenControls.reset();
      this.components.gridStatus.reset();

      console.log("Application reset to initial state");
      this.modules.accessibility.announceToScreenReader(
        "Grid prototype reset to initial state"
      );
    } catch (error) {
      console.error("Error resetting application:", error);
    }
  }

  /**
   * Destroy application and cleanup
   */
  destroy() {
    try {
      // Clear event bus
      this.eventBus.clear();

      // Destroy components
      Object.values(this.components).forEach((component) => {
        if (component && typeof component.destroy === "function") {
          component.destroy();
        }
      });

      // Clear references
      this.modules = {};
      this.components = {};
      this.eventBus = null;
      this.isInitialized = false;

      // Clear debug helper
      if (window.debugGrid) {
        delete window.debugGrid;
      }

      console.log("Application destroyed and cleaned up");
    } catch (error) {
      console.error("Error destroying application:", error);
    }
  }
}

/**
 * Initialize application when DOM is ready
 */
document.addEventListener("DOMContentLoaded", () => {
  try {
    const app = new GridPrototypeApp();
    app.init();

    // Make app globally available for debugging
    window.gridApp = app;
  } catch (error) {
    console.error("Failed to initialize Grid Prototype Application:", error);

    // Show user-friendly error message
    const container = document.getElementById("grid-container");
    if (container) {
      container.innerHTML = `
        <div style="text-align: center; padding: 40px; color: #d32f2f;">
          <h3>Application Error</h3>
          <p>Failed to initialize the grid prototype. Please refresh the page and try again.</p>
          <p style="font-size: 12px; color: #666;">Error: ${error.message}</p>
        </div>
      `;
    }
  }
});
