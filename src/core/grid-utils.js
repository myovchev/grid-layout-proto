/**
 * Grid Utilities Module
 *
 * Contains utility functions for grid operations and calculations
 * @module GridUtils
 */

import { gridConfig } from "../config/grid-config.js";
import { CONSTANTS } from "../config/constants.js";
import { screenSizes } from "../config/screen-sizes.js";

/**
 * Utility functions for grid operations
 */
export const GridUtils = {
  /**
   * Calculate total columns used by a collection of items
   * @param {Array} items - Array of grid items
   * @returns {number} Total columns used
   */
  calculateUsedColumns(items) {
    return items.reduce((total, item) => total + (item.colspan || 0), 0);
  },

  /**
   * Get optimal colspan based on remaining columns
   * @param {number} remainingColumns - Number of remaining columns
   * @returns {number} Suggested colspan value
   */
  getOptimalColspan(remainingColumns) {
  if (remainingColumns === 0) return 0;
  const preferred = Math.min(CONSTANTS.DEFAULT_COLSPAN, gridConfig.totalColumns);
  if (remainingColumns >= preferred) return preferred;
  return Math.max(CONSTANTS.MIN_COLSPAN, Math.min(remainingColumns, preferred));
  },

  /**
   * Generate a unique ID for grid items
   * @returns {string} Unique identifier
   */
  generateUniqueId() {
    return gridConfig.generateId();
  },

  /**
   * Calculate grid utilization percentage
   * @param {number} usedColumns - Number of columns in use
   * @param {number} totalColumns - Total available columns
   * @returns {number} Utilization percentage (0-100)
   */
  calculateUtilization(usedColumns, totalColumns = gridConfig.totalColumns) {
    if (totalColumns === 0) return 0;
    return Math.round((usedColumns / totalColumns) * 100);
  },

  /**
   * Get grid statistics for analysis
   * @param {Array} items - Array of grid items
   * @returns {Object} Statistics object
   */
  getGridStatistics(items) {
    const usedColumns = this.calculateUsedColumns(items);
  const totalColumns = gridConfig.totalColumns;
    const remainingColumns = totalColumns - usedColumns;

    return {
      totalItems: items.length,
      usedColumns,
      remainingColumns,
      totalColumns,
      utilization: this.calculateUtilization(usedColumns, totalColumns),
      averageColspan: items.length > 0 ? usedColumns / items.length : 0,
      largestItem:
        items.length > 0 ? Math.max(...items.map((item) => item.colspan)) : 0,
      smallestItem:
        items.length > 0 ? Math.min(...items.map((item) => item.colspan)) : 0,
    };
  },

  /**
   * Sort items by various criteria
   * @param {Array} items - Array of grid items
   * @param {string} criteria - Sorting criteria ('order', 'colspan', 'created')
   * @param {boolean} ascending - Sort direction
   * @returns {Array} Sorted array of items
   */
  sortItems(items, criteria = "order", ascending = true) {
    const sortedItems = [...items];

    sortedItems.sort((a, b) => {
      let valueA, valueB;

      switch (criteria) {
        case "colspan":
          valueA = a.colspan;
          valueB = b.colspan;
          break;
        case "created":
          valueA = a.created;
          valueB = b.created;
          break;
        case "order":
        default:
          valueA = a.order;
          valueB = b.order;
          break;
      }

      if (ascending) {
        return valueA - valueB;
      } else {
        return valueB - valueA;
      }
    });

    return sortedItems;
  },

  /**
   * Filter items by criteria
   * @param {Array} items - Array of grid items
   * @param {Object} filters - Filter criteria
   * @returns {Array} Filtered array of items
   */
  filterItems(items, filters = {}) {
    return items.filter((item) => {
      if (filters.minColspan && item.colspan < filters.minColspan) return false;
      if (filters.maxColspan && item.colspan > filters.maxColspan) return false;
      if (filters.createdAfter && item.created < filters.createdAfter)
        return false;
      if (filters.createdBefore && item.created > filters.createdBefore)
        return false;
      return true;
    });
  },

  /**
   * Check if two grid states are equivalent
   * @param {Object} state1 - First grid state
   * @param {Object} state2 - Second grid state
   * @returns {boolean} True if states are equivalent
   */
  compareGridStates(state1, state2) {
    if (state1.items.length !== state2.items.length) return false;

    for (let i = 0; i < state1.items.length; i++) {
      const item1 = state1.items[i];
      const item2 = state2.items[i];

      if (
        item1.id !== item2.id ||
        item1.colspan !== item2.colspan ||
        item1.order !== item2.order
      ) {
        return false;
      }
    }

    return true;
  },

  /**
   * Create a deep copy of grid items
   * @param {Array} items - Array of grid items
   * @returns {Array} Deep copy of items
   */
  cloneItems(items) {
    return items.map((item) => ({ ...item }));
  },

  /**
   * Validate item structure
   * @param {Object} item - Grid item to validate
   * @returns {boolean} True if item structure is valid
   */
  isValidItem(item) {
    return (
      item &&
      typeof item.id === "string" &&
      typeof item.colspan === "number" &&
      item.colspan >= CONSTANTS.MIN_COLSPAN &&
  item.colspan <= gridConfig.totalColumns &&
      typeof item.order === "number" &&
      typeof item.position === "number"
    );
  },

  /**
   * Get item by position
   * @param {Array} items - Array of grid items
   * @param {number} position - Position to find
   * @returns {Object|null} Item at position or null
   */
  getItemByPosition(items, position) {
    return items.find((item) => item.position === position) || null;
  },

  /**
   * Calculate layout efficiency
   * @param {Array} items - Array of grid items
   * @returns {Object} Efficiency metrics
   */
  calculateLayoutEfficiency(items) {
    const stats = this.getGridStatistics(items);

    return {
      spaceUtilization: stats.utilization,
      itemDistribution: {
        small: items.filter((item) => item.colspan <= Math.max(CONSTANTS.MIN_COLSPAN * 2, 2)).length,
        medium: items.filter((item) => item.colspan > Math.max(CONSTANTS.MIN_COLSPAN * 2, 2) && item.colspan <= Math.floor(gridConfig.totalColumns / 2))
          .length,
        large: items.filter((item) => item.colspan > Math.floor(gridConfig.totalColumns / 2)).length,
      },
      averageItemSize: stats.averageColspan,
      layoutDensity: stats.totalItems / gridConfig.totalColumns,
    };
  },

  /**
   * Format colspan value for display
   * @param {number} colspan - Colspan value
   * @returns {string} Formatted string
   */
  formatColspan(colspan) {
    if (colspan === 1) return "1 column";
    return `${colspan} columns`;
  },

  /**
   * Get friendly name for screen size
   * @param {string} screenSize - Screen size key
   * @returns {string} Friendly name
   */
  getScreenSizeName(screenSize) {
    // Build name -> label from screenSizes
    const names = Object.fromEntries(
      Object.entries(screenSizes).map(([key, config]) => [key, config.label])
    );
    return names[screenSize] || screenSize;
  },
};
