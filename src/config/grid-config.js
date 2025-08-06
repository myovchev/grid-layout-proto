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
export const gridConfig = {
  totalColumns: 12, // Must be even number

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
    return this.totalColumns > 0 && this.totalColumns % 2 === 0;
  },
};
