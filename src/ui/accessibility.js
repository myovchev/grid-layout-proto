/**
 * Accessibility Module
 *
 * Handles screen reader announcements and accessibility features
 * @module Accessibility
 */

import { CONSTANTS } from "../config/constants.js";

/**
 * Screen reader and accessibility functions
 */
export const Accessibility = {
  /**
   * Initialize accessibility features
   */
  init() {
    this.createAriaLiveRegion();
    this.setupKeyboardNavigation();
    this.addAccessibilityStyles();
  },

  /**
   * Create ARIA live region for screen reader announcements
   */
  createAriaLiveRegion() {
    // Remove existing region if present
    const existingRegion = document.getElementById("aria-live-region");
    if (existingRegion) {
      existingRegion.remove();
    }

    // Create new ARIA live region
    const liveRegion = document.createElement("div");
    liveRegion.id = "aria-live-region";
    liveRegion.setAttribute("aria-live", "polite");
    liveRegion.setAttribute("aria-atomic", "true");
    liveRegion.className = "sr-only";
    liveRegion.style.cssText = `
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    `;

    document.body.appendChild(liveRegion);
  },

  /**
   * Announce message to screen readers
   * @param {string} message - Message to announce
   * @param {string} priority - Announcement priority ('polite' or 'assertive')
   */
  announceToScreenReader(message, priority = "polite") {
    if (!message) return;

    let liveRegion = document.getElementById("aria-live-region");

    if (!liveRegion) {
      this.createAriaLiveRegion();
      liveRegion = document.getElementById("aria-live-region");
    }

    // Update aria-live attribute if needed
    if (liveRegion.getAttribute("aria-live") !== priority) {
      liveRegion.setAttribute("aria-live", priority);
    }

    // Clear previous message and add new one
    liveRegion.textContent = "";

    // Small delay to ensure screen readers pick up the change
    setTimeout(() => {
      liveRegion.textContent = message;
    }, 100);

    console.log(`Screen reader announcement: ${message}`);
  },

  /**
   * Update ARIA labels for dynamic content
   */
  updateAriaLabels() {
    // Update button states
    const addButton = document.getElementById("add-cell-btn");
    if (addButton) {
      addButton.setAttribute("aria-label", CONSTANTS.ARIA_LABELS.ADD_CELL);
    }

    const clearButton = document.getElementById("clear-all-btn");
    if (clearButton) {
      clearButton.setAttribute("aria-label", CONSTANTS.ARIA_LABELS.CLEAR_ALL);
    }

    // Update grid items
    const gridItems = document.querySelectorAll(".item");
    gridItems.forEach((item) => {
      const colspan = item.getAttribute("data-colspan");
      const internalId = item.getAttribute("data-internal-id");
      const label = `Grid item ${internalId}, spans ${colspan} column${
        colspan > 1 ? "s" : ""
      }`;
      item.setAttribute("aria-label", label);
    });
  },

  /**
   * Setup keyboard navigation for the application
   */
  setupKeyboardNavigation() {
    // Ensure all interactive elements are keyboard accessible
    const interactiveElements = document.querySelectorAll(
      "button, .item, .size-btn"
    );

    interactiveElements.forEach((element) => {
      if (!element.hasAttribute("tabindex")) {
        element.setAttribute("tabindex", "0");
      }
    });

    // Add keyboard help overlay
    this.createKeyboardHelpOverlay();
  },

  /**
   * Create keyboard help overlay
   */
  createKeyboardHelpOverlay() {
    // Create help button
    const helpButton = document.createElement("button");
    helpButton.id = "keyboard-help-btn";
    helpButton.className = "help-button";
    helpButton.innerHTML = "?";
    helpButton.setAttribute("aria-label", "Show keyboard shortcuts");
    helpButton.title = "Keyboard shortcuts (?)";

    // Position help button
    helpButton.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: #4a90e2;
      color: white;
      border: none;
      font-size: 18px;
      cursor: pointer;
      z-index: 1000;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
    `;

    document.body.appendChild(helpButton);

    // Create help overlay
    const overlay = document.createElement("div");
    overlay.id = "keyboard-help-overlay";
    overlay.className = "keyboard-help-overlay";
    overlay.style.display = "none";
    overlay.innerHTML = `
      <div class="keyboard-help-content">
        <h3>Keyboard Shortcuts</h3>
        <ul>
          <li><kbd>M</kbd> - Manage mode</li>
          <li><kbd>P</kbd> - Preview mode</li>
          <li><kbd>A</kbd> - Add new grid cell</li>
          <li><kbd>C</kbd> - Clear all cells</li>
          <li><kbd>1</kbd> - Switch to Desktop view</li>
          <li><kbd>2</kbd> - Switch to Tablet view</li>
          <li><kbd>3</kbd> - Switch to Mobile view</li>
          <li><kbd>Tab</kbd> - Navigate between elements</li>
          <li><kbd>Enter/Space</kbd> - Activate buttons</li>
          <li><kbd>?</kbd> - Toggle this help</li>
        </ul>
        <button id="close-help" class="close-help-btn">Close</button>
      </div>
    `;

    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0,0,0,0.8);
      display: none;
      justify-content: center;
      align-items: center;
      z-index: 1001;
    `;

    document.body.appendChild(overlay);

    // Event listeners for help
    const toggleHelp = () => {
      overlay.style.display =
        overlay.style.display === "none" ? "flex" : "none";
    };

    helpButton.addEventListener("click", toggleHelp);
    document.getElementById("close-help").addEventListener("click", toggleHelp);

    // Close on escape key
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && overlay.style.display === "flex") {
        toggleHelp();
      }
      if (event.key === "?" && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        toggleHelp();
      }
    });

    // Close on overlay click
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) {
        toggleHelp();
      }
    });
  },

  /**
   * Add accessibility-specific CSS styles
   */
  addAccessibilityStyles() {
    const style = document.createElement("style");
    style.textContent = `
      /* Screen reader only class */
      .sr-only {
        position: absolute !important;
        width: 1px !important;
        height: 1px !important;
        padding: 0 !important;
        margin: -1px !important;
        overflow: hidden !important;
        clip: rect(0, 0, 0, 0) !important;
        white-space: nowrap !important;
        border: 0 !important;
      }

      /* Focus styles */
      .item:focus,
      button:focus,
      .size-btn:focus {
        outline: 3px solid #4a90e2;
        outline-offset: 2px;
      }

      /* High contrast mode support */
      @media (prefers-contrast: high) {
        .item {
          border: 2px solid currentColor;
        }
        
        button {
          border: 2px solid currentColor;
        }
      }

      /* Reduced motion support */
      @media (prefers-reduced-motion: reduce) {
        * {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.01ms !important;
        }
      }

      /* Keyboard help overlay styles */
      .keyboard-help-content {
        background: var(--surface-color);
        color: var(--text-primary);
        padding: 30px;
        border-radius: 8px;
        max-width: 500px;
        width: 90%;
      }

      .keyboard-help-content h3 {
        margin-top: 0;
        margin-bottom: 20px;
        color: var(--text-primary);
      }

      .keyboard-help-content ul {
        list-style: none;
        padding: 0;
        margin: 0 0 20px 0;
      }

      .keyboard-help-content li {
        padding: 8px 0;
        display: flex;
        align-items: center;
        color: var(--text-primary);
      }

      .keyboard-help-content kbd {
        background: var(--background-color);
        border: 1px solid var(--border-color);
        border-radius: 3px;
        padding: 4px 8px;
        font-family: monospace;
        margin-right: 10px;
        min-width: 30px;
        text-align: center;
        color: var(--text-primary);
      }

      .close-help-btn {
        background: var(--primary-color);
        color: white;
        border: none;
        padding: 10px 20px;
        border-radius: 5px;
        cursor: pointer;
        transition: background-color var(--transition-fast);
      }

      .close-help-btn:hover {
        background: var(--primary-hover);
      }

      .close-help-btn:hover {
        background: #357abd;
      }
    `;

    document.head.appendChild(style);
  },

  /**
   * Announce grid status changes
   * @param {Object} stats - Grid statistics
   */
  announceGridStatus(stats) {
    const message = `Grid status: ${stats.usedColumns} of ${stats.totalColumns} columns used, ${stats.remainingColumns} remaining`;
    this.announceToScreenReader(message);
  },

  /**
   * Announce screen size changes
   * @param {string} screenSize - New screen size
   * @param {Object} config - Screen size configuration
   */
  announceScreenSizeChange(screenSize, config) {
    const message = `${CONSTANTS.SCREEN_READER.SCREEN_SIZE_CHANGED} ${
      config.label || config.name
    }`;
    this.announceToScreenReader(message);
  },

  /**
   * Set focus on specific element
   * @param {HTMLElement|string} element - Element or selector
   */
  setFocus(element) {
    const targetElement =
      typeof element === "string" ? document.querySelector(element) : element;

    if (targetElement && typeof targetElement.focus === "function") {
      targetElement.focus();
    }
  },

  /**
   * Create skip links for better navigation
   */
  createSkipLinks() {
    const skipLinks = document.createElement("div");
    skipLinks.className = "skip-links";
    skipLinks.innerHTML = `
      <a href="#grid-controls" class="skip-link">Skip to grid controls</a>
      <a href="#grid-container" class="skip-link">Skip to grid</a>
    `;

    // Style skip links
    const style = document.createElement("style");
    style.textContent = `
      .skip-links {
        position: absolute;
        top: -40px;
        left: 6px;
        z-index: 1000;
      }

      .skip-link {
        position: absolute;
        left: -10000px;
        width: 1px;
        height: 1px;
        overflow: hidden;
      }

      .skip-link:focus {
        position: static;
        width: auto;
        height: auto;
        background: #000;
        color: #fff;
        padding: 8px 12px;
        text-decoration: none;
        border-radius: 3px;
        font-weight: bold;
      }
    `;

    document.head.appendChild(style);
    document.body.insertBefore(skipLinks, document.body.firstChild);
  },

  /**
   * Check if user prefers reduced motion
   * @returns {boolean} True if user prefers reduced motion
   */
  prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  },

  /**
   * Check if user prefers high contrast
   * @returns {boolean} True if user prefers high contrast
   */
  prefersHighContrast() {
    return window.matchMedia("(prefers-contrast: high)").matches;
  },

  /**
   * Get preferred color scheme
   * @returns {string} 'dark' or 'light'
   */
  getPreferredColorScheme() {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  },
};
