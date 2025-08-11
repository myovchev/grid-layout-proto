/**
 * DOM Manager Module
 *
 * Handles DOM manipulation and element creation for the grid
 * @module DOMManager
 */

import { CONSTANTS } from "../config/constants.js";
import { gridConfig } from "../config/grid-config.js";
import { EVENTS } from "../core/event-bus.js";

/**
 * DOM manipulation and element creation class
 */
export class DOMManager {
  constructor(eventBus = null) {
    this.eventBus = eventBus; // Optional for backward compatibility
    this.gridContainer = document.getElementById("grid-container");
    this.columnsUsedCount = document.getElementById("columns-used-count");
    this.columnsRemainingCount = document.getElementById(
      "columns-remaining-count"
    );
    this.preview = document.getElementById("preview");
    this.currentSizeLabel = document.getElementById("current-size-label");

    // Validate DOM elements exist
    this.validateDOMElements();
  }

  /**
   * Validate that required DOM elements exist
   * @throws {Error} If required elements are missing
   */
  validateDOMElements() {
    const requiredElements = {
      "grid-container": this.gridContainer,
      "columns-used-count": this.columnsUsedCount,
      "columns-remaining-count": this.columnsRemainingCount,
      preview: this.preview,
      "current-size-label": this.currentSizeLabel,
    };

    for (const [name, element] of Object.entries(requiredElements)) {
      if (!element) {
        throw new Error(`Required DOM element not found: ${name}`);
      }
    }
  }

  /**
   * Create a DOM element for a grid item
   * @param {Object} item - Grid item object
   * @returns {HTMLElement} Created DOM element
   */
  createGridItemElement(item, options = {}) {
    const { suppressDevicePrefixed = false } = options;
    const element = document.createElement("div");
    element.className = "item";
    element.setAttribute("data-id", item.id);
    element.setAttribute("data-colspan", item.colspan);
    element.setAttribute("data-internal-id", item.internalId);
    // Set CSS order variable for placement influence
    if (typeof item.order === "number") {
      element.style.setProperty("--order", item.order);
    }
    if (item.start != null) {
      element.setAttribute("data-start", item.start);
      element.style.setProperty("--colstart", item.start);
    }
    // Multi-row defaults and attributes
    const rowstart = item.rowstart ?? 1;
    const rowspan = item.rowspan ?? 1;
    element.setAttribute("data-rowstart", rowstart);
    element.setAttribute("data-rowspan", rowspan);
    element.style.setProperty("--rowstart", rowstart);
    element.style.setProperty("--rowspan", rowspan);

    // Set CSS variables for current (non-prefixed) from the active device's live state
  element.style.setProperty("--span", item.colspan);
  element.style.setProperty("--colspan", item.colspan);
  if (typeof item.order === "number") element.style.setProperty("--order", item.order);
    if (item.start != null) element.style.setProperty("--colstart", item.start);
    element.style.setProperty("--rowstart", item.rowstart ?? 1);
    element.style.setProperty("--rowspan", item.rowspan ?? 1);
    // Also set prefixed vars for active device, if any
  try {
      if (!suppressDevicePrefixed) {
        const activeDevice = window.gridApp?.modules?.gridState?.activeDevice || "desktop";
        if (activeDevice && activeDevice !== "desktop") {
          // Set both for compatibility
          element.style.setProperty(`--${activeDevice}-span`, item.colspan);
          element.style.setProperty(`--${activeDevice}-colspan`, item.colspan);
          if (item.start != null) element.style.setProperty(`--${activeDevice}-colstart`, item.start);
          element.style.setProperty(`--${activeDevice}-rowstart`, item.rowstart ?? 1);
          element.style.setProperty(`--${activeDevice}-rowspan`, item.rowspan ?? 1);
          if (typeof item.order === "number") element.style.setProperty(`--${activeDevice}-order`, item.order);
        }
      }
    } catch (_) { /* no-op */ }

    // Create item content container
    const content = document.createElement("div");
    content.className = "item-content";
    content.textContent = item.internalId; // Display internal ID for user readability

    // Create remove button
    const removeButton = document.createElement("button");
    removeButton.className = "item-remove-btn";
    removeButton.innerHTML = "×";
    removeButton.setAttribute(
      "aria-label",
      `Remove grid item ${item.internalId}`
    );
    removeButton.title = `Remove item ${item.internalId}`;

    // Create resize handle
    const resizeHandle = document.createElement("button");
    resizeHandle.className = "item-resize-handle";
    resizeHandle.setAttribute(
      "aria-label",
      `Resize grid item ${item.internalId}`
    );
    resizeHandle.title = `Resize item ${item.internalId}`;

  // Create left resize handle
    const resizeHandleLeft = document.createElement("button");
    resizeHandleLeft.className = "item-resize-handle-left";
    resizeHandleLeft.setAttribute(
      "aria-label",
      `Resize left for grid item ${item.internalId}`
    );
    resizeHandleLeft.title = `Resize left ${item.internalId}`;

    // Create top and bottom resize handles (vertical)
    const resizeHandleTop = document.createElement("button");
    resizeHandleTop.className = "item-resize-handle-top";
    resizeHandleTop.setAttribute(
      "aria-label",
      `Resize up for grid item ${item.internalId}`
    );
    resizeHandleTop.title = `Resize up ${item.internalId}`;

    const resizeHandleBottom = document.createElement("button");
    resizeHandleBottom.className = "item-resize-handle-bottom";
    resizeHandleBottom.setAttribute(
      "aria-label",
      `Resize down for grid item ${item.internalId}`
    );
    resizeHandleBottom.title = `Resize down ${item.internalId}`;

    // Add resize handle event listeners
    resizeHandle.addEventListener("mousedown", (event) => {
      event.preventDefault();
      event.stopPropagation();

      // Use event bus if available
      if (this.eventBus) {
        this.eventBus.emit(EVENTS.USER_RESIZE_START, {
          itemId: item.id,
          element: element,
          startX: event.clientX,
          side: "right",
        });
      }
    });

    // Left handle events
    resizeHandleLeft.addEventListener("mousedown", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (this.eventBus) {
        this.eventBus.emit(EVENTS.USER_RESIZE_START, {
          itemId: item.id,
          element: element,
          startX: event.clientX,
          side: "left",
        });
      }
    });

    // Vertical handles events
    resizeHandleTop.addEventListener("mousedown", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (this.eventBus) {
        this.eventBus.emit(EVENTS.USER_RESIZE_START, {
          itemId: item.id,
          element: element,
          startY: event.clientY,
          axis: "y",
          side: "top",
        });
      }
    });
    resizeHandleBottom.addEventListener("mousedown", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (this.eventBus) {
        this.eventBus.emit(EVENTS.USER_RESIZE_START, {
          itemId: item.id,
          element: element,
          startY: event.clientY,
          axis: "y",
          side: "bottom",
        });
      }
    });

    // Add keyboard support for resize handle
    resizeHandle.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        // Toggle resize controls instead of starting drag
        if (this.eventBus) {
          // Find and trigger the resize controls toggle if it exists
          const resizeToggle = element.querySelector(".item-resize-toggle-btn");
          if (resizeToggle) {
            resizeToggle.click();
          }
        }
      }
    });

    // Add remove button event listener
    removeButton.addEventListener("click", (event) => {
      event.stopPropagation(); // Prevent item click event

      // Use event bus if available, otherwise fall back to custom events
      if (this.eventBus) {
        this.eventBus.emit(EVENTS.USER_REMOVE_ITEM, { itemId: item.id });
      } else {
        // Fallback for backward compatibility
        const customEvent = new CustomEvent("gridItemRemoveClicked", {
          detail: { item, element },
          bubbles: true,
        });
        document.dispatchEvent(customEvent);
      }
    });

  // Append content, remove button, and resize handles
    element.appendChild(content);
    element.appendChild(removeButton);
    element.appendChild(resizeHandle);
  element.appendChild(resizeHandleLeft);
  // Vertical handles (Phase 6)
  // Append vertical handles once
  element.appendChild(resizeHandleTop);
  element.appendChild(resizeHandleBottom);

  // Ensure initial visibility of vertical resize handles reflects current row boundaries
  this.updateResizeHandleVisibility(element);

    // Create move handle
    const moveHandle = document.createElement("button");
    moveHandle.className = "item-move-handle";
    moveHandle.setAttribute("aria-label", `Move grid item ${item.internalId}`);
    moveHandle.title = "Move";
    moveHandle.textContent = "⋮⋮";
    element.appendChild(moveHandle);

    moveHandle.addEventListener("mousedown", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (this.eventBus) {
        this.eventBus.emit(EVENTS.USER_DRAG_START, {
          itemId: item.id,
          element,
          startX: event.clientX,
          startY: event.clientY,
        });
      }
    });

    // Add ARIA labels for accessibility
    element.setAttribute("role", "gridcell");
    element.setAttribute(
      "aria-label",
      `Grid item ${item.internalId}, row ${rowstart}, spans ${item.colspan} cols × ${rowspan} rows`
    );
    element.setAttribute("tabindex", "0");

    // Add click event listener for visual feedback
    element.addEventListener("click", (event) => {
      console.log(`Item ${item.id} (internal: ${item.internalId}) clicked`);
      this.showClickFeedback(element);

      // Use event bus if available, otherwise fall back to custom events
      if (this.eventBus) {
        // Just show feedback for now, could emit a different event for item interactions
        console.log("Grid item clicked via event bus");
      } else {
        // Fallback for backward compatibility
        const customEvent = new CustomEvent("gridItemClicked", {
          detail: { item, element },
        });
        element.dispatchEvent(customEvent);
      }
    });

    // Add keyboard support
    element.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        element.click();
      }
    });

    // Remove empty message if it exists
    this.removeEmptyMessage();

    this.gridContainer.appendChild(element);

    return element;
  }

  /**
   * Remove an item element from the DOM
   * @param {string} itemId - ID of the item to remove
   * @returns {boolean} True if element was found and removed
   */
  removeGridItemElement(itemId) {
    const element = this.gridContainer.querySelector(`[data-id="${itemId}"]`);
    if (element) {
      element.remove();

      // Show empty message if no items remain
      if (this.gridContainer.children.length === 0) {
        this.showEmptyMessage();
      }

      return true;
    }
    return false;
  }

  /**
   * Update an existing grid item element
   * @param {string} itemId - ID of the item to update
   * @param {Object} properties - Properties to update
   */
  updateGridItemElement(itemId, properties) {
    const element = this.gridContainer.querySelector(`[data-id="${itemId}"]`);
    if (!element) {
      console.warn(`Cannot update element: item ${itemId} not found in DOM`);
      return;
    }

    // Update colspan if provided
    if (properties.colspan !== undefined) {
      element.setAttribute("data-colspan", properties.colspan);
      element.style.setProperty("--span", properties.colspan);
      element.style.setProperty("--colspan", properties.colspan);

      // Get the internal ID from the data attribute for a clean aria-label
      const internalId = element.getAttribute("data-internal-id");
        const rstart = parseInt(element.getAttribute("data-rowstart") || "1");
        const rspan = parseInt(element.getAttribute("data-rowspan") || "1");
        element.setAttribute(
          "aria-label",
          `Grid item ${internalId}, row ${rstart}, spans ${properties.colspan} cols × ${rspan} rows`
        );
    // Prefixed per-device var
      try {
        const activeDevice = window.gridApp?.modules?.gridState?.activeDevice || "desktop";
        if (activeDevice && activeDevice !== "desktop") {
          element.style.setProperty(`--${activeDevice}-span`, properties.colspan);
          element.style.setProperty(`--${activeDevice}-colspan`, properties.colspan);
        }
      } catch(_) {}
    }

    // Update start placement if provided
    if (properties.start !== undefined) {
      element.setAttribute("data-start", properties.start);
      element.style.setProperty("--colstart", properties.start);
  try {
        const activeDevice = window.gridApp?.modules?.gridState?.activeDevice || "desktop";
        if (activeDevice && activeDevice !== "desktop") {
          element.style.setProperty(`--${activeDevice}-colstart`, properties.start);
        }
      } catch(_) {}
    }

    // Update order if provided
    if (properties.order !== undefined) {
      element.style.setProperty("--order", properties.order);
    }

    // Update row placement if provided
    if (properties.rowstart !== undefined) {
      element.setAttribute("data-rowstart", properties.rowstart);
      element.style.setProperty("--rowstart", properties.rowstart);
  try {
        const activeDevice = window.gridApp?.modules?.gridState?.activeDevice || "desktop";
        if (activeDevice && activeDevice !== "desktop") {
          element.style.setProperty(`--${activeDevice}-rowstart`, properties.rowstart);
        }
      } catch(_) {}
    }
    if (properties.rowspan !== undefined) {
      element.setAttribute("data-rowspan", properties.rowspan);
      element.style.setProperty("--rowspan", properties.rowspan);
      try {
        const activeDevice = window.gridApp?.modules?.gridState?.activeDevice || "desktop";
        if (activeDevice && activeDevice !== "desktop") {
          element.style.setProperty(`--${activeDevice}-rowspan`, properties.rowspan);
        }
      } catch(_) {}
    }

    // Recompute vertical handle visibility when row placement changes
    if (properties.rowstart !== undefined || properties.rowspan !== undefined) {
      this.updateResizeHandleVisibility(element);
    }

    // Refresh ARIA label if any of the relevant properties changed
    if (
      properties.colspan !== undefined ||
      properties.rowstart !== undefined ||
      properties.rowspan !== undefined
    ) {
      const internalId = element.getAttribute("data-internal-id");
      const rstart = parseInt(
        (properties.rowstart ?? element.getAttribute("data-rowstart")) || "1"
      );
      const rspan = parseInt(
        (properties.rowspan ?? element.getAttribute("data-rowspan")) || "1"
      );
      const cspan = parseInt(
        (properties.colspan ?? element.getAttribute("data-colspan")) || "1"
      );
      element.setAttribute(
        "aria-label",
        `Grid item ${internalId}, row ${rstart}, spans ${cspan} cols × ${rspan} rows`
      );
    }

    // Update other properties as needed
    if (properties.textContent !== undefined) {
      // Update only the content div, not the entire element
      const contentDiv = element.querySelector(".item-content");
      if (contentDiv) {
        contentDiv.textContent = properties.textContent;
      }
    }
  }

  /**
   * Control grid container visibility (used for device auto-layout mode)
   * @param {boolean} visible
   */
  setGridVisibility(visible) {
    if (this.gridContainer) {
      this.gridContainer.style.display = visible ? "grid" : "none";
    }
  }

  setContainerDeviceAttr(device) {
    if (!this.gridContainer) return;
    if (device) this.gridContainer.setAttribute("data-device", device);
    else this.gridContainer.removeAttribute("data-device");
  }

  /**
   * Sync CSS --order for all item elements from provided items
   * @param {Array} items - Array of state items with id and order
   */
  syncItemOrders(items = []) {
    items.forEach((it) => {
      const el = this.gridContainer.querySelector(`[data-id="${it.id}"]`);
      if (el && typeof it.order === "number") {
        el.style.setProperty("--order", it.order);
      }
    });
  }

  // ---- Drag/drop visual helpers (stubs minimal) ----
  showDropIndicators(validStarts = [], currentStart = 1, span = 1) {
    // Optional: create simple vertical lines for valid starts
    // Keep minimal to avoid style changes; can be expanded later
  }

  clearDropIndicators() {
    // Remove any dynamically added indicators (if implemented)
  }

  createDragGhost(element) {
    const container = this.gridContainer;
    // Ensure container is positioned for absolute children
    const currentPos = getComputedStyle(container).position;
    if (!currentPos || currentPos === "static") {
      container.style.position = "relative";
    }

  const rect = element.getBoundingClientRect();
  const containerRect = container.getBoundingClientRect();

    const ghost = document.createElement("div");
    ghost.className = "drag-ghost"; // no .item class to avoid grid placement
    ghost.style.left = rect.left - containerRect.left + "px";
    ghost.style.top = rect.top - containerRect.top + "px";
    ghost.style.width = rect.width + "px";
    ghost.style.height = rect.height + "px";
    container.appendChild(ghost);
    return ghost;
  }

  updateDragGhostPosition(targetStart, span) {
    if (!this.gridContainer) return;
  const style = getComputedStyle(this.gridContainer);
  const rawCols =
    style.getPropertyValue("--grid-columns") ||
    this.gridContainer.style.getPropertyValue("--grid-columns") ||
    String(gridConfig.totalColumns);
  const colsVar = parseInt(rawCols);
  const cols = Number.isFinite(colsVar) && colsVar > 0 ? colsVar : gridConfig.totalColumns;
  const containerRect = this.gridContainer.getBoundingClientRect();
  const gap = parseFloat(style.columnGap || style.gap) || 0;
  // Compute track width (exclude gaps between tracks)
  const trackWidth = (containerRect.width - gap * (cols - 1)) / cols;
    const left = (targetStart - 1) * (trackWidth + gap);
  const width = span * trackWidth + (span - 1) * gap;
    const ghost = this.gridContainer.querySelector(".drag-ghost");
    if (ghost) {
      ghost.style.left = left + "px";
      ghost.style.width = Math.max(0, width) + "px";
    }
  }

  /**
   * Update drag ghost position in 2D (row and column)
   * @param {number} targetRow - 1-based row index
   * @param {number} targetStart - 1-based column start
   * @param {number} span - column span
   */
  updateDragGhostPosition2D(targetRow, targetStart, span) {
    if (!this.gridContainer) return;
    const style = getComputedStyle(this.gridContainer);
    const rawCols =
      style.getPropertyValue("--grid-columns") ||
      this.gridContainer.style.getPropertyValue("--grid-columns") ||
      String(gridConfig.totalColumns);
    const colsVar = parseInt(rawCols);
    const cols = Number.isFinite(colsVar) && colsVar > 0 ? colsVar : gridConfig.totalColumns;
    const containerRect = this.gridContainer.getBoundingClientRect();
    const gap = parseFloat(style.columnGap || style.gap) || 0;
    const rowGap = parseFloat(style.rowGap || style.gap) || gap;
    const trackWidth = (containerRect.width - gap * (cols - 1)) / cols;
    const left = (targetStart - 1) * (trackWidth + gap);
    const width = span * trackWidth + (span - 1) * gap;
    const ghost = this.gridContainer.querySelector(".drag-ghost");
    if (ghost) {
      const rowHeight = ghost.getBoundingClientRect().height; // approx track height
      const top = (targetRow - 1) * (rowHeight + rowGap);
      ghost.style.left = left + "px";
      ghost.style.top = top + "px";
      ghost.style.width = Math.max(0, width) + "px";
    }
  }

  /**
   * Toggle validity styling for the drag ghost element
   * @param {boolean} valid - Whether the current preview position is valid
   */
  setDragGhostValidity(valid) {
    const ghost = this.gridContainer.querySelector(".drag-ghost");
    if (!ghost) return;
    ghost.classList.toggle("drag-ghost--invalid", !valid);
    ghost.setAttribute("aria-invalid", String(!valid));
  }

  /**
   * Update grid status display
   * @param {Object} stats - Grid statistics object
   */
  updateGridStatus(stats) {
    if (this.columnsUsedCount) {
      this.columnsUsedCount.textContent = stats.usedColumns;
    }

    if (this.columnsRemainingCount) {
      this.columnsRemainingCount.textContent = stats.remainingColumns;
    }

    // Update ARIA live region for screen readers
    this.updateStatusAria(stats);
  }

  /**
   * Update ARIA live region for status changes
   * @param {Object} stats - Grid statistics object
   */
  updateStatusAria(stats) {
    let ariaRegion = document.getElementById("grid-status-aria");

    if (!ariaRegion) {
      ariaRegion = document.createElement("div");
      ariaRegion.id = "grid-status-aria";
      ariaRegion.setAttribute("aria-live", "polite");
      ariaRegion.setAttribute("aria-atomic", "true");
      ariaRegion.className = "sr-only";
      document.body.appendChild(ariaRegion);
    }

    const statusText = `${stats.usedColumns} of ${stats.totalColumns} columns used, ${stats.remainingColumns} remaining`;
    ariaRegion.textContent = statusText;
  }

  /**
   * Clear all grid items from the DOM
   */
  clearGrid() {
    this.gridContainer.innerHTML = "";
    this.showEmptyMessage();
  }

  /**
   * Show empty grid message
   */
  showEmptyMessage() {
    if (!this.gridContainer.querySelector(".empty-grid-message")) {
      const emptyMessage = document.createElement("div");
      emptyMessage.className = "empty-grid-message";
      emptyMessage.textContent = 'Click "Add Cell" to start building your grid';
      emptyMessage.setAttribute("role", "status");
      emptyMessage.setAttribute("aria-label", "Grid is empty");
      this.gridContainer.appendChild(emptyMessage);
    }
  }

  /**
   * Remove empty grid message
   */
  removeEmptyMessage() {
    const emptyMessage = this.gridContainer.querySelector(
      ".empty-grid-message"
    );
    if (emptyMessage) {
      emptyMessage.remove();
    }
  }

  /**
   * Update screen size display
   * @param {string} screenSize - Current screen size
   * @param {Object} config - Screen size configuration
   */
  updateScreenSizeDisplay(screenSize, config) {
    if (this.currentSizeLabel) {
      this.currentSizeLabel.textContent = config.label || config.name;
    }

    // Update preview wrapper class
    if (this.preview) {
      const sizes = ["desktop", "tablet", "mobile"];
      this.preview.classList.remove(...sizes);
      this.preview.classList.add(screenSize);
    }

  // In new preview model, CSS handles columns via container queries; no JS mutation needed
  }

  /**
   * Update grid columns CSS variable based on screen size
   * @param {string} screenSize - Current screen size
   */
  updateGridColumns(screenSize) {
    // Deprecated; kept for backward compatibility
    const cols = String(gridConfig.totalColumns);
    this.gridContainer.style.setProperty("--grid-columns", cols);
  }

  /**
   * Update grid rows CSS variable based on total rows
   * @param {number} totalRows
   */
  updateGridRows(totalRows) {
    if (this.gridContainer) {
      const rows = String(Math.max(1, totalRows || 1));
      this.gridContainer.style.setProperty("--grid-rows", rows);
    }
    // After rows change, update visibility of vertical handles for all items
    try {
      this.getAllGridItemElements().forEach((el) => this.updateResizeHandleVisibility(el));
    } catch (_) {
      // No-op if container/items unavailable
    }
  }

  /**
   * Update visibility of top/bottom resize handles for a given item element
   * Hides top handle if item is in first row; hides bottom if item ends at last row.
   * @param {HTMLElement} element - The grid item element (.item)
   */
  updateResizeHandleVisibility(element) {
    if (!element || !this.gridContainer) return;
    const top = element.querySelector('.item-resize-handle-top');
    const bottom = element.querySelector('.item-resize-handle-bottom');
    if (!top && !bottom) return;

    const style = getComputedStyle(this.gridContainer);
    const totalRowsRaw = style.getPropertyValue('--grid-rows') || '1';
    const totalRows = parseInt(totalRowsRaw, 10) || 1;

    const rstart = parseInt(element.getAttribute('data-rowstart') || '1', 10) || 1;
    const rspan = parseInt(element.getAttribute('data-rowspan') || '1', 10) || 1;
    const rend = rstart + rspan - 1;

    // If the item spans more than one row, always allow both handles
    // so users can shrink from top or bottom even at grid boundaries.
    if (rspan > 1) {
      if (top) top.style.display = '';
      if (bottom) bottom.style.display = '';
      return;
    }

    // Single-row items: apply boundary-based visibility
    if (top) {
      top.style.display = rstart <= 1 ? 'none' : '';
    }
    if (bottom) {
      bottom.style.display = rend >= totalRows ? 'none' : '';
    }
  }

  /**
   * Show visual click feedback on an element
   * @param {HTMLElement} element - Element to show feedback on
   */
  showClickFeedback(element) {
    element.classList.add(CONSTANTS.CSS_CLASSES.CLICK_FEEDBACK);

    setTimeout(() => {
      element.classList.remove(CONSTANTS.CSS_CLASSES.CLICK_FEEDBACK);
    }, CONSTANTS.ANIMATION_DURATION);
  }

  /**
   * Get all grid item elements
   * @returns {NodeList} All grid item elements
   */
  getAllGridItemElements() {
    return this.gridContainer.querySelectorAll(".item");
  }

  /**
   * Get grid item element by ID
   * @param {string} itemId - ID of the item
   * @returns {HTMLElement|null} Grid item element or null
   */
  getGridItemElement(itemId) {
    return this.gridContainer.querySelector(`[data-id="${itemId}"]`);
  }

  /**
   * Highlight specific grid items
   * @param {Array} itemIds - Array of item IDs to highlight
   * @param {string} highlightClass - CSS class to apply
   */
  highlightItems(itemIds, highlightClass = "highlighted") {
    // Remove existing highlights
    this.clearHighlights(highlightClass);

    // Add highlights to specified items
    itemIds.forEach((itemId) => {
      const element = this.getGridItemElement(itemId);
      if (element) {
        element.classList.add(highlightClass);
      }
    });
  }

  /**
   * Clear all highlights
   * @param {string} highlightClass - CSS class to remove
   */
  clearHighlights(highlightClass = "highlighted") {
    const highlightedElements = this.gridContainer.querySelectorAll(
      `.${highlightClass}`
    );
    highlightedElements.forEach((element) => {
      element.classList.remove(highlightClass);
    });
  }

  /**
   * Animate element addition
   * @param {HTMLElement} element - Element to animate
   */
  animateElementAddition(element) {
    element.style.opacity = "0";
    element.style.transform = "scale(0.8)";

    // Force reflow
    element.offsetHeight;

    element.style.transition = `opacity ${CONSTANTS.ANIMATION_DURATION}ms ease, transform ${CONSTANTS.ANIMATION_DURATION}ms ease`;
    element.style.opacity = "1";
    element.style.transform = "scale(1)";

    setTimeout(() => {
      element.style.transition = "";
    }, CONSTANTS.ANIMATION_DURATION);
  }

  /**
   * Animate element removal
   * @param {HTMLElement} element - Element to animate
   * @returns {Promise} Promise that resolves when animation completes
   */
  animateElementRemoval(element) {
    return new Promise((resolve) => {
      element.style.transition = `opacity ${CONSTANTS.ANIMATION_DURATION}ms ease, transform ${CONSTANTS.ANIMATION_DURATION}ms ease`;
      element.style.opacity = "0";
      element.style.transform = "scale(0.8)";

      setTimeout(() => {
        element.remove();
        resolve();
      }, CONSTANTS.ANIMATION_DURATION);
    });
  }
}
