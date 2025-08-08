/**
 * Grid Configuration Module
 *
 * Contains the main configuration object for grid settings and validation
 * @module GridConfig
 */

/**
 * Main grid configuration object
 * @type {Object}
 */
import { CONSTANTS } from "./constants.js";

export const gridConfig = {
  // Source of truth comes from app constants
  totalColumns: CONSTANTS.MAX_COLUMNS,

  /**
   * Generate a random string ID for grid items
   * @returns {string} 8-character random string
   */
  generateId: () => {
    return Math.random().toString(36).substring(2, 10);
  },

  /**
   * Validate configuration settings
   * @returns {boolean} True if configuration is valid
   */
  isValid() {
    // Allow any positive integer number of columns
    return Number.isInteger(this.totalColumns) && this.totalColumns > 0;
  },
};
