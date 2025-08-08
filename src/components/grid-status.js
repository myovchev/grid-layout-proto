/**
 * Grid Status Component Module
 *
 * Manages grid status display (no rendering, uses existing HTML)
 * @module GridStatus
 */

import { GridUtils } from "../core/grid-utils.js";
import { gridConfig } from "../config/grid-config.js";
import { CONSTANTS } from "../config/constants.js";

/**
 * Status display logic
 */
export class GridStatus {
  constructor(gridState, domManager) {
    this.gridState = gridState;
    this.domManager = domManager;

    // Get DOM elements
    this.columnsUsedCount = document.getElementById("columns-used-count");
    this.columnsRemainingCount = document.getElementById(
      "columns-remaining-count"
    );
  this.columnsTotalCount = document.getElementById("columns-total-count");
    this.gridStatusContainer = document.querySelector(".grid-status");
  this.rowsCountEl = document.getElementById("rows-count");

    // Track previous values for change detection
    this.previousStats = null;

    this.validateElements();
  }

  /**
   * Validate that required DOM elements exist
   * @throws {Error} If required elements are missing
   */
  validateElements() {
    if (!this.columnsUsedCount) {
      throw new Error("Columns used count element not found in DOM");
    }
    if (!this.columnsRemainingCount) {
      throw new Error("Columns remaining count element not found in DOM");
    }
    if (!this.columnsTotalCount) {
      // Optional element; create it if missing to avoid stale hardcoded label
      const usedSpan = this.columnsUsedCount;
      if (usedSpan && usedSpan.parentElement) {
        const totalSpan = document.createElement("span");
        totalSpan.id = "columns-total-count";
        totalSpan.textContent = String(this.gridState.maxColumns);
        // Insert after used counter within the label
        usedSpan.insertAdjacentElement("afterend", totalSpan);
      }
      this.columnsTotalCount = document.getElementById("columns-total-count");
    }
  }

  /**
   * Update status display in existing HTML elements
   */
  update() {
    const stats = this.getCurrentStats();

    // Ensure the total placeholder is populated even before animations
    if (this.columnsTotalCount && !this.columnsTotalCount.textContent) {
      this.columnsTotalCount.textContent = String(stats.totalColumns);
    }

    // Update basic counters
    this.updateCounters(
      stats.usedColumns,
      stats.remainingColumns,
      stats.totalColumns
    );

    // Update advanced status if elements exist
    this.updateAdvancedStatus(stats);

    // Store current stats for next comparison
    this.previousStats = { ...stats };
  }

  /**
   * Get current grid statistics
   * @returns {Object} Current statistics
   */
  getCurrentStats() {
    return {
      usedColumns: this.gridState.usedColumns,
      remainingColumns: this.gridState.remainingColumns,
      totalColumns: this.gridState.maxColumns,
  totalRows: this.gridState.totalRows || 1,
      totalItems: this.gridState.totalItems,
      utilization: GridUtils.calculateUtilization(
        this.gridState.usedColumns,
        this.gridState.maxColumns
      ),
      efficiency: GridUtils.calculateLayoutEfficiency(this.gridState.items),
    };
  }

  /**
   * Update counter values in the DOM
   * @param {number} used - Used columns count
   * @param {number} remaining - Remaining columns count
   * @param {number} total - Total columns count
   */
  updateCounters(used, remaining, total) {
    if (this.columnsUsedCount) {
      this.animateValueChange(this.columnsUsedCount, used);
    }

    if (this.columnsRemainingCount) {
      this.animateValueChange(this.columnsRemainingCount, remaining);
    }

    if (this.columnsTotalCount && parseInt(this.columnsTotalCount.textContent) !== total) {
      this.columnsTotalCount.textContent = String(total);
    }

    // Update ARIA live region
    this.updateAriaLiveRegion(used, remaining, total);
    // Update rows count element if present
    if (this.rowsCountEl) {
      this.rowsCountEl.textContent = String(this.gridState.totalRows || 1);
    }
  }

  /**
   * Animate value change in an element
   * @param {HTMLElement} element - Element to update
   * @param {number} newValue - New value to display
   */
  animateValueChange(element, newValue) {
    const currentValue = parseInt(element.textContent) || 0;

    if (currentValue !== newValue) {
      // Add visual feedback for changes
      element.classList.add("value-changing");

  // Simple counter animation for small changes (scaled by default colspan)
  const smallStep = Math.max(1, CONSTANTS.DEFAULT_COLSPAN);
  if (Math.abs(newValue - currentValue) <= smallStep) {
        this.animateCounter(element, currentValue, newValue);
      } else {
        element.textContent = newValue;
      }

      setTimeout(() => {
        element.classList.remove("value-changing");
      }, 300);
    }
  }

  /**
   * Animate counter from old value to new value
   * @param {HTMLElement} element - Element to animate
   * @param {number} from - Starting value
   * @param {number} to - Ending value
   */
  animateCounter(element, from, to) {
    const duration = 200;
    const steps = Math.abs(to - from);
    const stepDuration = duration / steps;
    const increment = to > from ? 1 : -1;

    let current = from;
    const interval = setInterval(() => {
      current += increment;
      element.textContent = current;

      if (current === to) {
        clearInterval(interval);
      }
    }, stepDuration);
  }

  /**
   * Update ARIA live region for screen readers
   * @param {number} used - Used columns
   * @param {number} remaining - Remaining columns
   * @param {number} total - Total columns
   */
  updateAriaLiveRegion(used, remaining, total) {
    const rows = this.gridState.totalRows || 1;
    const statusText = `Grid status: ${used} of ${total} columns used, ${remaining} remaining, rows ${rows}`;

    // Use DOM manager's updateStatusAria if available
    if (
      this.domManager &&
      typeof this.domManager.updateStatusAria === "function"
    ) {
      this.domManager.updateStatusAria({
        usedColumns: used,
        remainingColumns: remaining,
        totalColumns: total,
      });
    }
  }

  /**
   * Update advanced status information
   * @param {Object} stats - Current statistics
   */
  updateAdvancedStatus(stats) {
    // Look for additional status elements that might exist
    const utilizationElement = document.getElementById("grid-utilization");
    if (utilizationElement) {
      utilizationElement.textContent = `${stats.utilization}%`;

      // Add visual indicator based on utilization
      utilizationElement.className = this.getUtilizationClass(
        stats.utilization
      );
    }

    const efficiencyElement = document.getElementById("grid-efficiency");
    if (efficiencyElement) {
      const efficiency = Math.round(stats.efficiency.spaceUtilization);
      efficiencyElement.textContent = `${efficiency}% efficient`;
    }

    const itemCountElement = document.getElementById("item-count");
    if (itemCountElement) {
      itemCountElement.textContent = `${stats.totalItems} item${
        stats.totalItems !== 1 ? "s" : ""
      }`;
    }
  }

  /**
   * Get CSS class based on utilization percentage
   * @param {number} utilization - Utilization percentage
   * @returns {string} CSS class name
   */
  getUtilizationClass(utilization) {
    if (utilization >= 90) return "utilization-high";
    if (utilization >= 70) return "utilization-medium";
    if (utilization >= 40) return "utilization-low";
    return "utilization-empty";
  }

  /**
   * Highlight status area temporarily
   * @param {string} type - Type of highlight
   */
  highlightStatus(type) {
    if (!this.gridStatusContainer) return;

    this.gridStatusContainer.classList.add(`highlight-${type}`);

    setTimeout(() => {
      this.gridStatusContainer.classList.remove(`highlight-${type}`);
    }, 1000);
  }

  /**
   * Show temporary status message
   * @param {string} message - Message to show
   * @param {string} type - Message type ('info', 'warning', 'success', 'error')
   */
  showStatusMessage(message, type = "info") {
    // Create or update status message element
    let messageElement =
      this.gridStatusContainer?.querySelector(".status-message");

    if (!messageElement) {
      messageElement = document.createElement("div");
      messageElement.className = "status-message";
      messageElement.setAttribute("role", "status");
      messageElement.setAttribute("aria-live", "polite");

      if (this.gridStatusContainer) {
        this.gridStatusContainer.appendChild(messageElement);
      }
    }

    messageElement.textContent = message;
    messageElement.className = `status-message status-${type}`;

    // Auto-remove message
    setTimeout(() => {
      if (messageElement.parentNode) {
        messageElement.remove();
      }
    }, 3000);
  }

  /**
   * Create detailed status report
   * @returns {Object} Detailed status report
   */
  createDetailedReport() {
    const stats = this.getCurrentStats();
    const items = this.gridState.items;

    return {
      summary: {
        totalItems: stats.totalItems,
        usedColumns: stats.usedColumns,
        remainingColumns: stats.remainingColumns,
        utilization: `${stats.utilization}%`,
      },
      distribution: {
        smallItems: items.filter((item) => item.colspan <= Math.max(CONSTANTS.MIN_COLSPAN * 2, 2)).length,
        mediumItems: items.filter(
          (item) => item.colspan > Math.max(CONSTANTS.MIN_COLSPAN * 2, 2) && item.colspan <= Math.floor(gridConfig.totalColumns / 2)
        ).length,
        largeItems: items.filter((item) => item.colspan > Math.floor(gridConfig.totalColumns / 2)).length,
      },
      efficiency: stats.efficiency,
      recommendations: this.getRecommendations(stats),
    };
  }

  /**
   * Get recommendations based on current state
   * @param {Object} stats - Current statistics
   * @returns {Array} Array of recommendation strings
   */
  getRecommendations(stats) {
    const recommendations = [];

  if (stats.remainingColumns > Math.floor(gridConfig.totalColumns / 2)) {
      recommendations.push(
        "Consider adding larger items to use remaining space efficiently"
      );
    }

  const smallSpaceThreshold = Math.max(CONSTANTS.MIN_COLSPAN * 3, 3);
  if (stats.remainingColumns > 0 && stats.remainingColumns < smallSpaceThreshold) {
      recommendations.push(
        "Limited space remaining - consider small items or resize existing ones"
      );
    }

    if (stats.utilization < 50 && stats.totalItems > 0) {
      recommendations.push(
        "Grid has low utilization - consider adding more items"
      );
    }

    if (
      stats.efficiency.itemDistribution.large >
      stats.efficiency.itemDistribution.small +
        stats.efficiency.itemDistribution.medium
    ) {
      recommendations.push(
        "Consider balancing large and small items for better layout"
      );
    }

    return recommendations;
  }

  /**
   * Export status data for debugging
   * @returns {Object} Exportable status data
   */
  exportStatus() {
    return {
      currentStats: this.getCurrentStats(),
      previousStats: this.previousStats,
      detailedReport: this.createDetailedReport(),
      timestamp: Date.now(),
    };
  }

  /**
   * Reset status display
   */
  reset() {
    this.previousStats = null;
    this.update();

    // Clear any temporary messages
    const statusMessages =
      this.gridStatusContainer?.querySelectorAll(".status-message");
    statusMessages?.forEach((message) => message.remove());

    // Remove highlight classes
    if (this.gridStatusContainer) {
      const highlightClasses = Array.from(
        this.gridStatusContainer.classList
      ).filter((cls) => cls.startsWith("highlight-"));
      highlightClasses.forEach((cls) =>
        this.gridStatusContainer.classList.remove(cls)
      );
    }
  }

  /**
   * Get component statistics for debugging
   * @returns {Object} Component statistics
   */
  getStats() {
    return {
      hasUsedCountElement: !!this.columnsUsedCount,
      hasRemainingCountElement: !!this.columnsRemainingCount,
  hasTotalCountElement: !!this.columnsTotalCount,
      hasStatusContainer: !!this.gridStatusContainer,
      currentDisplayedUsed: this.columnsUsedCount?.textContent,
      currentDisplayedRemaining: this.columnsRemainingCount?.textContent,
  currentDisplayedTotal: this.columnsTotalCount?.textContent,
  currentDisplayedRows: this.rowsCountEl?.textContent,
      hasPreviousStats: !!this.previousStats,
    };
  }

  /**
   * Cleanup component
   */
  destroy() {
    this.reset();

    // Clear references
    this.gridState = null;
    this.domManager = null;
    this.previousStats = null;
  }
}
