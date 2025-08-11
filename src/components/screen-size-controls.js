/**
 * Screen Size Controls Component Module
 *
 * Manages screen size preview controls (UI only, no business logic)
 * @module ScreenSizeControls
 */

import { screenSizes } from "../config/screen-sizes.js";
import { CONSTANTS } from "../config/constants.js";
import { EVENTS } from "../core/event-bus.js";

/**
 * Screen size preview controls UI logic
 */
export class ScreenSizeControls {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.screenSizes = screenSizes;
    this.currentSize = CONSTANTS.DEFAULT_SCREEN_SIZE;

    // Get DOM elements
    this.sizeButtons = document.querySelectorAll(".size-btn");
    this.currentSizeLabel = document.getElementById("current-size-label");
    this.sizeButtonsContainer = document.querySelector(".size-buttons");

    this.validateElements();
    this.setupStateListeners();
  }

  /**
   * Validate that required DOM elements exist
   * @throws {Error} If required elements are missing
   */
  validateElements() {
    if (!this.sizeButtons || this.sizeButtons.length === 0) {
      throw new Error("Screen size buttons not found in DOM");
    }
    if (!this.currentSizeLabel) {
      throw new Error("Current size label not found in DOM");
    }
  }

  /**
   * Setup listeners for state changes
   */
  setupStateListeners() {
    // Listen for screen size changes
    this.eventBus.on(EVENTS.SCREEN_SIZE_CHANGED, (data) => {
      this.setActiveSize(data.newSize);
    });
  }

  /**
   * Initialize the component
   */
  init() {
    this.bindEvents();
    this.setupInitialState();
  }

  /**
   * Bind event listeners to DOM elements
   */
  bindEvents() {
    this.sizeButtons.forEach((button) => {
      button.addEventListener("click", (event) => {
        const newSize = event.target.getAttribute("data-size");
        this.eventBus.emit(EVENTS.USER_CHANGE_SCREEN_SIZE, { newSize });
      });

      button.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          const newSize = event.target.getAttribute("data-size");
          this.eventBus.emit(EVENTS.USER_CHANGE_SCREEN_SIZE, { newSize });
        }
      });
    });

    // Setup keyboard shortcuts (preview mode only)
    document.addEventListener("keydown", (event) => {
      // Check for modifier keys to avoid conflicts
      if (event.ctrlKey || event.altKey || event.metaKey) {
        return;
      }

      // Only in preview mode
      if (window.gridApp && window.gridApp.mode !== "preview") {
        return;
      }

      // Only handle if not in input fields
      if (
        event.target.tagName === "INPUT" ||
        event.target.tagName === "TEXTAREA"
      ) {
        return;
      }
      // Build from the screen sizes i + 1 -> name
      const sizeMap = Object.entries(this.screenSizes).reduce(
        (acc, [key], index) => {
          acc[(index + 1)] = key; 
          return acc;
        },
        {}
      );

      const targetSize = sizeMap[event.key];
      if (targetSize) {
        event.preventDefault();
        this.eventBus.emit(EVENTS.USER_CHANGE_SCREEN_SIZE, {
          newSize: targetSize,
        });
      }
    });
  }

  /**
   * Setup initial screen size state
   */
  setupInitialState() {
    // Set initial active state
    this.setActiveSize(this.currentSize);

    // Add screen size information to buttons
    this.sizeButtons.forEach((button) => {
      const size = button.getAttribute("data-size");
      const config = this.screenSizes[size];

      if (config) {
        button.title = `Switch to ${config.label} view`;
        button.setAttribute("aria-label", `Switch to ${config.label} view`);
      }
    });
  // If hidden by app in Manage mode, mark aria-hidden for accessibility
  const host = document.querySelector('.size-buttons');
  const label = document.querySelector('.current-size');
  if (host && host.classList.contains('hidden')) host.setAttribute('aria-hidden', 'true');
  if (label && label.classList.contains('hidden')) label.setAttribute('aria-hidden', 'true');
  }

  /**
   * Set active size button and update current label
   * @param {string} size - Size to set as active
   */
  setActiveSize(size) {
    // Remove active class from all buttons
    this.sizeButtons.forEach((btn) =>
      btn.classList.remove(CONSTANTS.CSS_CLASSES.ACTIVE)
    );

    // Add active class to selected button
    const targetButton = this.getButtonForSize(size);
    if (targetButton) {
      targetButton.classList.add(CONSTANTS.CSS_CLASSES.ACTIVE);
    }

    // Update current size label
    this.updateCurrentSizeLabel(size);
    this.currentSize = size;
  }

  /**
   * Update the current size label
   * @param {string} size - New size to display
   */
  updateCurrentSizeLabel(size) {
    if (this.currentSizeLabel) {
      const config = this.screenSizes[size];
      this.currentSizeLabel.textContent = config ? `${config.label} (${config.width})` : size;
    }
  }

  /**
   * Get button element for a specific size
   * @param {string} size - Size to find button for
   * @returns {HTMLElement|null} Button element or null
   */
  getButtonForSize(size) {
    return Array.from(this.sizeButtons).find(
      (btn) => btn.getAttribute("data-size") === size
    );
  }

  /**
   * Get stats for debugging
   * @returns {Object} Component stats
   */
  getStats() {
    return {
      currentSize: this.currentSize,
      availableSizes: Object.keys(this.screenSizes),
      buttonCount: this.sizeButtons.length,
      hasCurrentLabel: !!this.currentSizeLabel,
    };
  }

  /**
   * Reset component to default state
   */
  reset() {
    this.setActiveSize(CONSTANTS.DEFAULT_SCREEN_SIZE);
  }

  /**
   * Destroy component and cleanup
   */
  destroy() {
    // Clear references
    this.sizeButtons = null;
    this.currentSizeLabel = null;
    this.sizeButtonsContainer = null;
    this.eventBus = null;
  }
}
