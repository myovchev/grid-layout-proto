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
import { DeviceLayoutControls } from "./components/device-layout-controls.js";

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
  this.mode = "manage"; // manage | preview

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

  // New: device layout controls (per-breakpoint state selector)
  this.components.deviceLayoutControls = new DeviceLayoutControls(this.eventBus);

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
    // Mode switch
    document.getElementById("mode-manage")?.addEventListener("change", (e) => {
      if (e.target.checked) this.setMode("manage");
    });
    document.getElementById("mode-preview")?.addEventListener("change", (e) => {
      if (e.target.checked) this.setMode("preview");
    });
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

  // Device layout events
  this.eventBus.on(EVENTS.USER_CHANGE_DEVICE_LAYOUT, ({ device }) => this.handleChangeDeviceLayout(device));
  this.eventBus.on(EVENTS.USER_TOGGLE_DEVICE_AUTO_LAYOUT, ({ device, enabled }) => this.handleToggleDeviceAuto(device, enabled));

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
   * Switch Manage/Preview mode
   */
  setMode(mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    const isPreview = mode === "preview";
    // Toggle visibility: in Manage -> hide screen preview UI; in Preview -> hide Grid Management
    const controls = document.querySelector(".controls");
    const gridControls = document.querySelector(".grid-controls");
    const sizeButtons = document.querySelector(".size-buttons");
    const currentLabelWrap = document.querySelector(".current-size");
    if (isPreview) {
      // Show screen preview UI
  if (sizeButtons) { sizeButtons.classList.remove("hidden"); sizeButtons.removeAttribute("aria-hidden"); }
  if (currentLabelWrap) { currentLabelWrap.classList.remove("hidden"); currentLabelWrap.removeAttribute("aria-hidden"); }
      // Hide grid management section
      gridControls?.classList.add("hidden");
      // Switch preview container to simple rendering (hide item controls via CSS class)
  const previewEl = document.getElementById("preview");
  previewEl?.classList.add("preview-mode");
  // Ensure grid container is visible in preview
  const container = document.getElementById("grid-container");
  if (container) container.style.display = "grid";
  // Allow container queries to control rows in preview; remove inline rows var
  try { container?.style.removeProperty("--grid-rows"); } catch(_) {}
  // Remove manage-mode auto visibility flag in preview
  try { container?.removeAttribute("data-auto"); } catch(_) {}

  // Reset preview device to default on entering Preview
      this.handleScreenSizeChange(CONSTANTS.DEFAULT_SCREEN_SIZE);
      try {
        // If we're currently on the default device in Manage mode, snapshot it so preview uses the latest desktop baseline
        const st = this.modules.gridState;
        if (st.isDefaultDevice(st.activeDevice)) {
          st.saveDefaultBaseFromCurrent();
        }
        // Also, if currently on a non-default manual device, persist its live state before building preview
        if (!st.isDefaultDevice(st.activeDevice) && st.getDeviceAuto(st.activeDevice) === false) {
          st.saveCurrentToDevice(st.activeDevice);
        }
      } catch (_) {}
      // Build union-based preview DOM and expose device CSS vars
      try {
        this.emitDeviceCSSVariables();
        this.renderPreviewUnion();
      } catch (_) {}
      try {
        const sizes = ["desktop", "tablet", "mobile"];
        const previewEl2 = document.getElementById("preview");
        previewEl2?.classList.remove(...sizes);
        previewEl2?.classList.add(CONSTANTS.DEFAULT_SCREEN_SIZE);
        const btns = document.querySelectorAll('.size-btn');
        btns.forEach(b => b.classList.remove(CONSTANTS.CSS_CLASSES.ACTIVE));
        document.querySelector(`.size-btn[data-size="${CONSTANTS.DEFAULT_SCREEN_SIZE}"]`)?.classList.add(CONSTANTS.CSS_CLASSES.ACTIVE);
        const cfg = this.components.screenControls?.screenSizes?.[CONSTANTS.DEFAULT_SCREEN_SIZE];
        if (cfg) document.getElementById('current-size-label').textContent = `${cfg.label} (${cfg.width})`;
        if (this.components.screenControls) this.components.screenControls.currentSize = CONSTANTS.DEFAULT_SCREEN_SIZE;
      } catch(_) {}
    } else {
      // Hide screen preview UI in manage mode
  if (sizeButtons) { sizeButtons.classList.add("hidden"); sizeButtons.setAttribute("aria-hidden", "true"); }
  if (currentLabelWrap) { currentLabelWrap.classList.add("hidden"); currentLabelWrap.setAttribute("aria-hidden", "true"); }
      // Show grid management
      gridControls?.classList.remove("hidden");
      const previewEl = document.getElementById("preview");
      previewEl?.classList.remove("preview-mode");
      // Reset preview to default device visually
      if (previewEl) {
        previewEl.classList.remove("mobile", "tablet");
        previewEl.classList.add(CONSTANTS.DEFAULT_SCREEN_SIZE);
      }
      // Reset UI label and active button to default
      try {
        const btns = document.querySelectorAll('.size-btn');
        btns.forEach(b => b.classList.remove(CONSTANTS.CSS_CLASSES.ACTIVE));
        const defBtn = document.querySelector(`.size-btn[data-size="${CONSTANTS.DEFAULT_SCREEN_SIZE}"]`);
        defBtn?.classList.add(CONSTANTS.CSS_CLASSES.ACTIVE);
        const label = document.getElementById('current-size-label');
        const cfg = this.components.screenControls?.screenSizes?.[CONSTANTS.DEFAULT_SCREEN_SIZE];
        if (label && cfg) label.textContent = `${cfg.label} (${cfg.width})`;
        // Update internal current size in the component for consistency
        if (this.components.screenControls) {
          this.components.screenControls.currentSize = CONSTANTS.DEFAULT_SCREEN_SIZE;
        }
      } catch(_) {}

      // Force switch active device layout back to default on entering Manage mode
      try {
        this.handleChangeDeviceLayout(CONSTANTS.DEFAULT_SCREEN_SIZE);
      } catch (_) {}
      // Restore inline rows var for manage interactions
      try {
        const gc = document.getElementById("grid-container");
        if (gc) gc.style.setProperty("--grid-rows", String(this.modules.gridState.totalRows || 1));
      } catch(_) {}
    }
    // Update ARIA announcement
    this.modules.accessibility?.announceToScreenReader(isPreview ? "Preview mode enabled" : "Manage mode enabled");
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
        case "m":
        case "M": {
          // Switch to Manage mode
          event.preventDefault();
          this.setMode("manage");
          try {
            const manage = document.getElementById("mode-manage");
            const preview = document.getElementById("mode-preview");
            if (manage) manage.checked = true;
            if (preview) preview.checked = false;
          } catch (_) {}
          break;
        }
        case "p":
        case "P": {
          // Switch to Preview mode
          event.preventDefault();
          this.setMode("preview");
          try {
            const manage = document.getElementById("mode-manage");
            const preview = document.getElementById("mode-preview");
            if (manage) manage.checked = false;
            if (preview) preview.checked = true;
          } catch (_) {}
          break;
        }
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
  this.components.deviceLayoutControls.init();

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

  // Default Manage mode: hide Screen Size Preview buttons/label
  document.querySelector(".size-buttons")?.classList.add("hidden");
  document.querySelector(".current-size")?.classList.add("hidden");

  // Preview is class/width-driven; no variable mutations needed

      // Add debug helper in development
      this.setupDebugHelper();

      // Mark as initialized
      this.isInitialized = true;

      // Emit initialization complete event
      this.eventBus.emit(EVENTS.GRID_STATE_CHANGED);

  // Also set initial device layout to default and reflect DOM
  this.modules.gridState.setActiveDevice(CONSTANTS.DEFAULT_SCREEN_SIZE);
  this.applyDeviceLayoutVisuals();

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
  if (this.mode === "preview") return; // freeze in preview
    if (this.isActiveDeviceAuto()) {
      return; // ignore mutations in auto layout mode
    }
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
  // DOMManager already sets non-prefixed and prefixed vars for the active device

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

  // Persist to appropriate namespace
  this.persistActiveDeviceStateIfManual();
  this.persistDefaultIfActive();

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
  if (this.mode === "preview") return;
  if (this.isActiveDeviceAuto()) return;
    const newTotal = this.modules.gridState.addRow();
    this.modules.domManager.updateGridRows(newTotal);
    this.eventBus.emit(EVENTS.GRID_ROWS_CHANGED, { totalRows: newTotal });
    this.eventBus.emit(EVENTS.GRID_ROW_ADDED, { row: newTotal });
    this.modules.accessibility.announceToScreenReader(
      `Grid row ${newTotal} added`
    );
  this.persistActiveDeviceStateIfManual();
  this.persistDefaultIfActive();
    // Update UI components for status
    this.updateAllComponents();
  }

  /**
   * Handle clearing all cells
   */
  handleClearAll() {
  if (this.mode === "preview") return;
  if (this.isActiveDeviceAuto()) return;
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
  this.persistActiveDeviceStateIfManual();
  this.persistDefaultIfActive();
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
  if (this.mode === "preview") return;
  if (this.isActiveDeviceAuto()) return;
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
  this.persistActiveDeviceStateIfManual();
  this.persistDefaultIfActive();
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
  if (this.mode === "preview") return;
  if (this.isActiveDeviceAuto()) return;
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
  this.persistActiveDeviceStateIfManual();
  this.persistDefaultIfActive();
  // Ensure prefixed vars are refreshed for all devices after a resize
  this._syncPerItemDevicePrefixedVars();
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
  if (this.mode === "preview") return;
  if (this.isActiveDeviceAuto()) return;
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
  this.persistActiveDeviceStateIfManual();
  this.persistDefaultIfActive();
  this._syncPerItemDevicePrefixedVars();
    } catch (error) {
      console.error("Error moving item:", error.message);
      this.modules.feedback.showErrorFeedback(
        document.querySelector(`[data-id="${itemId}"]`),
        "Failed to move item"
      );
    }
  }

  persistActiveDeviceStateIfManual() {
    const st = this.modules.gridState;
    const dev = st.activeDevice;
    if (!st.isDefaultDevice(dev) && st.getDeviceAuto(dev) === false) {
      st.saveCurrentToDevice(dev);
      this.emitDeviceCSSVariables();
    }
  }

  persistDefaultIfActive() {
    const st = this.modules.gridState;
    if (st.isDefaultDevice(st.activeDevice)) {
      st.saveDefaultBaseFromCurrent();
    }
  }

  isActiveDeviceAuto() {
    const st = this.modules.gridState;
    const dev = st.activeDevice;
    return !st.isDefaultDevice(dev) && st.getDeviceAuto(dev) === true;
  }

  /**
   * Handle screen size changes
   * @param {string} newSize - New screen size
   */
  handleScreenSizeChange(newSize) {
    try {
  // Only allow preview device switching in Preview mode
  if (this.mode !== "preview") return;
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

  // ---------- Device layout handling ----------
  handleChangeDeviceLayout(device) {
    const state = this.modules.gridState;
    const wasDevice = state.activeDevice;
    const wasDefault = state.isDefaultDevice(wasDevice);
    // If leaving default, capture baseline snapshot
    if (wasDefault) {
      state.saveDefaultBaseFromCurrent();
    }
    // If leaving a non-default manual device, persist its latest live state
    if (!wasDefault && state.getDeviceAuto(wasDevice) === false) {
      state.saveCurrentToDevice(wasDevice);
    }
    state.setActiveDevice(device);
    const isDefault = state.isDefaultDevice(device);

    if (!isDefault) {
      const auto = state.getDeviceAuto(device);
      if (auto === false) {
        // Manual mode: ensure a state exists, then load it into live state
        if (!state.hasDeviceState(device)) {
          // No state yet: copy saved default baseline into device namespace
          state.cloneDefaultToDevice(device);
          console.log(`Device ${device} initialized with copy of default state`);
        }
        // Load device state into current live state and rebuild DOM
        state.loadDeviceState(device, { fallbackToDefaultCopy: false });
        this.rebuildDOMFromState();
      }
    }
    // If switching back to default, restore baseline state into live
    if (isDefault) {
      state.loadDefaultBaseToCurrent();
      this.rebuildDOMFromState();
    }

    // Apply visuals (hide grid if auto, etc.)
    this.applyDeviceLayoutVisuals();
    // Inform controls of new selection and auto flag
    const autoEnabled = isDefault ? undefined : state.getDeviceAuto(device);
    this.eventBus.emit(EVENTS.DEVICE_LAYOUT_CHANGED, { device, isDefault, autoEnabled });
    // Update other components
    this.updateAllComponents();
    // Keep preview union in sync if user switches device layout while in preview
    if (this.mode === "preview") {
      // Persist default baseline and any active manual state before re-emitting
      try {
        if (state.isDefaultDevice(state.activeDevice)) {
          state.saveDefaultBaseFromCurrent();
        } else if (state.getDeviceAuto(state.activeDevice) === false) {
          state.saveCurrentToDevice(state.activeDevice);
        }
      } catch(_) {}
      this.emitDeviceCSSVariables();
      this.renderPreviewUnion();
    }
  }

  handleToggleDeviceAuto(device, enabled) {
    const state = this.modules.gridState;
    state.setDeviceAuto(device, enabled);
    if (state.activeDevice === device) {
      if (enabled) {
        // Switch to auto: visually hide grid, but keep default state untouched
        this.applyDeviceLayoutVisuals();
      } else {
        // Switch to manual: ensure a state exists; if not, copy default
        if (!state.hasDeviceState(device)) {
          state.saveCurrentToDevice(device); // copy whatever current live is (likely default)
        }
        state.loadDeviceState(device, { fallbackToDefaultCopy: false });
        this.rebuildDOMFromState();
        this.applyDeviceLayoutVisuals();
      }
      // Refresh components
      this.updateAllComponents();
      // If in preview, rebuild union to reflect new auto/manual flags immediately
      if (this.mode === "preview") {
        this.emitDeviceCSSVariables();
        this.renderPreviewUnion();
      }
    }
  }

  applyDeviceLayoutVisuals() {
    const state = this.modules.gridState;
    const device = state.activeDevice;
    const isDefault = state.isDefaultDevice(device);
    const auto = isDefault ? false : state.getDeviceAuto(device);
    const container = document.getElementById("grid-container");
    if (!container) return;
  // Expose manage-mode auto flag via data attribute instead of inline display
  container.setAttribute("data-auto", String(!isDefault && !!auto));
    // Reflect active device via data attribute when manual and non-default
    if (!isDefault && !auto) {
      container.setAttribute("data-device", device);
    } else {
      container.removeAttribute("data-device");
    }
    // Always expose CSS vars for all device states when available and non-auto per acceptance
    this.emitDeviceCSSVariables();
  }

  emitDeviceCSSVariables() {
    // Emit CSS variables for all device states if state exists and not auto
    const root = document.documentElement;
    const state = this.modules.gridState;
  const devices = Object.keys(screenSizes);
    // Expose auto flags as root data attributes for CSS branching in preview
    devices.forEach((dev) => {
      if (dev === CONSTANTS.DEFAULT_SCREEN_SIZE) return;
      const auto = state.getDeviceAuto(dev);
      root.setAttribute(`data-${dev}-auto`, String(!!auto));
    });
    devices.forEach((dev) => {
      const prefix = `--${dev}-`;
      root.style.removeProperty(prefix + "rows");
      if (dev === CONSTANTS.DEFAULT_SCREEN_SIZE) {
        const d = state.defaultBaseState;
        const rows = Math.max(1, (d && d.totalRows) || 1);
        root.style.setProperty(prefix + "rows", String(rows));
        return;
      }
      const entry = state.deviceStates?.[dev];
      if (entry && entry.state && entry.auto === false) {
        const rows = Math.max(1, entry.state.totalRows || 1);
        root.style.setProperty(prefix + "rows", String(rows));
      }
    });
    // Additionally, expose per-item prefixed vars for all devices on current DOM
    this._syncPerItemDevicePrefixedVars();
  }

  /**
   * Ensure each item element has prefixed CSS vars for every saved manual device state.
   * Non-prefixed vars already represent the active device (via create/update calls).
   */
  _syncPerItemDevicePrefixedVars() {
    const container = document.getElementById("grid-container");
    if (!container) return;
    const elements = container.querySelectorAll(".item");
    const state = this.modules.gridState;
    const devices = Object.keys(screenSizes);

    // Build a lookup map per device for quick item prop access
    const deviceMaps = {};
    devices.forEach((dev) => {
      if (dev === CONSTANTS.DEFAULT_SCREEN_SIZE) {
        // Desktop comes from the saved default baseline
        const base = state.defaultBaseState;
        if (base && Array.isArray(base.items)) {
          const map = new Map();
          (base.items || []).forEach((it) => map.set(it.id, it));
          deviceMaps[dev] = map;
        } else {
          deviceMaps[dev] = null;
        }
        return;
      }
      const entry = state.deviceStates?.[dev];
      if (entry && entry.state && entry.auto === false) {
        const map = new Map();
        (entry.state.items || []).forEach((it) => map.set(it.id, it));
        deviceMaps[dev] = map;
      } else {
        deviceMaps[dev] = null; // indicates we should clear any stale vars for this device
      }
    });

    elements.forEach((el) => {
      const id = el.getAttribute("data-id");
      devices.forEach((dev) => {
        const map = deviceMaps[dev];
        const prefix = `--${dev}-`;
        if (map) {
          const it = map.get(id);
          if (it) {
            if (it.start != null) el.style.setProperty(prefix + "colstart", it.start);
            el.style.setProperty(prefix + "colspan", it.colspan);
            el.style.setProperty(prefix + "span", it.colspan); // back-compat
            el.style.setProperty(prefix + "rowstart", it.rowstart ?? 1);
            el.style.setProperty(prefix + "rowspan", it.rowspan ?? 1);
            if (typeof it.order === "number") {
              el.style.setProperty(prefix + "order", it.order);
            } else {
              el.style.removeProperty(prefix + "order");
            }
          } else {
            // Item not present in that device's state; clear to avoid stale
            el.style.removeProperty(prefix + "colstart");
            el.style.removeProperty(prefix + "colspan");
            el.style.removeProperty(prefix + "span");
            el.style.removeProperty(prefix + "rowstart");
            el.style.removeProperty(prefix + "rowspan");
            el.style.removeProperty(prefix + "order");
          }
        } else {
          // No manual state for this device; ensure vars are cleared
          el.style.removeProperty(prefix + "colstart");
          el.style.removeProperty(prefix + "colspan");
          el.style.removeProperty(prefix + "span");
          el.style.removeProperty(prefix + "rowstart");
          el.style.removeProperty(prefix + "rowspan");
          el.style.removeProperty(prefix + "order");
        }
      });
    });
  }

  /**
   * Build the preview DOM as a union of all distinct items across default and manual device layouts.
   * Does not mutate application state. Only used in Preview mode.
   */
  renderPreviewUnion() {
    const dm = this.modules.domManager;
    const st = this.modules.gridState;
    // Clear container first
    dm.clearGrid();

    // Gather union of items: start with default baseline (desktop), then manual device states
    const unionMap = new Map(); // id -> { byDevice: {desktop|tablet|mobile: item}, representative: item }
    const devices = Object.keys(screenSizes);

    // Helper to add items for a device
    const addDeviceItems = (dev, items) => {
      (items || []).forEach((it) => {
        let entry = unionMap.get(it.id);
        if (!entry) {
          entry = { byDevice: {}, representative: null };
          unionMap.set(it.id, entry);
        }
        entry.byDevice[dev] = it;
        // Prefer desktop as representative; else first seen
        if (!entry.representative || dev === CONSTANTS.DEFAULT_SCREEN_SIZE) {
          entry.representative = it;
        }
      });
    };

    // Desktop baseline
    const base = st.defaultBaseState;
    if (base && Array.isArray(base.items)) addDeviceItems(CONSTANTS.DEFAULT_SCREEN_SIZE, base.items);
    // Manual devices
    devices.forEach((dev) => {
      if (dev === CONSTANTS.DEFAULT_SCREEN_SIZE) return;
      const entry = st.deviceStates?.[dev];
      if (entry && entry.state && entry.auto === false) {
        addDeviceItems(dev, entry.state.items || []);
      }
    });

    // Create DOM elements for union entries
    for (const [id, info] of unionMap.entries()) {
      const rep = info.representative;
      if (!rep) continue;
  // Avoid leaking active-device-prefixed vars from Manage mode into preview union items
  const el = dm.createGridItemElement(rep, { suppressDevicePrefixed: true });
      // Base non-prefixed vars from desktop if available else representative
      const baseIt = info.byDevice[CONSTANTS.DEFAULT_SCREEN_SIZE] || rep;
  el.style.setProperty("--colspan", baseIt.colspan);
      el.style.setProperty("--rowstart", baseIt.rowstart ?? 1);
      el.style.setProperty("--rowspan", baseIt.rowspan ?? 1);
      if (baseIt.start != null) el.style.setProperty("--colstart", baseIt.start);
      if (typeof baseIt.order === "number") el.style.setProperty("--order", baseIt.order);

      // Clear any stale device-prefixed vars first (desktop/tablet/mobile)
  ["desktop", "tablet", "mobile"].forEach((dev) => {
        const p = `--${dev}-`;
        el.style.removeProperty(p + "colstart");
        el.style.removeProperty(p + "colspan");
  // Clean up legacy alias variables if present
  el.style.removeProperty(p + "span");
        el.style.removeProperty(p + "rowstart");
        el.style.removeProperty(p + "rowspan");
        el.style.removeProperty(p + "order");
      });

      // Set per-device variables and visibility hints
      const inDesktop = Boolean(info.byDevice[CONSTANTS.DEFAULT_SCREEN_SIZE]);
      el.setAttribute("data-visible-desktop", String(inDesktop));
      devices.forEach((dev) => {
        if (dev === CONSTANTS.DEFAULT_SCREEN_SIZE) return;
        const it = info.byDevice[dev];
        const entry = st.deviceStates?.[dev];
        const deviceAuto = !entry || entry.auto !== false; // auto or undefined -> fallback to desktop
        const visible = it ? true : (deviceAuto ? inDesktop : false);
        el.setAttribute(`data-visible-${dev}`, String(visible));
        const prefix = `--${dev}-`;
  if (it) {
          if (it.start != null) el.style.setProperty(prefix + "colstart", it.start);
          el.style.setProperty(prefix + "colspan", it.colspan);
          el.style.setProperty(prefix + "rowstart", it.rowstart ?? 1);
          el.style.setProperty(prefix + "rowspan", it.rowspan ?? 1);
          if (typeof it.order === "number") el.style.setProperty(prefix + "order", it.order);
        }
      });
      // Also set desktop-prefixed vars when desktop copy exists
  if (inDesktop) {
        const it = info.byDevice[CONSTANTS.DEFAULT_SCREEN_SIZE];
        el.style.setProperty("--desktop-colspan", it.colspan);
        el.style.setProperty("--desktop-rowstart", it.rowstart ?? 1);
        el.style.setProperty("--desktop-rowspan", it.rowspan ?? 1);
        if (it.start != null) el.style.setProperty("--desktop-colstart", it.start);
        if (typeof it.order === "number") el.style.setProperty("--desktop-order", it.order);
      }
    }

  // Do not set inline --grid-rows here; container queries will set per-device via CSS vars
    // Announce state change for any listeners (purely visual here)
    this.eventBus.emit(EVENTS.GRID_STATE_CHANGED);
  // Final pass: ensure per-device prefixed vars reflect saved states precisely
  this._syncPerItemDevicePrefixedVars();
  }

  rebuildDOMFromState() {
    // Clear container and rebuild item elements from current state
    const dm = this.modules.domManager;
    const state = this.modules.gridState;
    dm.clearGrid();
    // Update rows var
    dm.updateGridRows(state.totalRows);
    // Add items
    state.items.forEach((it) => {
      const el = dm.createGridItemElement(it);
      dm.animateElementAddition(el);
    });
    dm.syncItemOrders(state.items);
    this.eventBus.emit(EVENTS.GRID_STATE_CHANGED);
  // After DOM rebuild, ensure prefixed vars for all devices are reflected
  this._syncPerItemDevicePrefixedVars();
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
