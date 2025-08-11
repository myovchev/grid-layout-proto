/**
 * Application Constants Module
 *
 * Contains global constants used throughout the application
 * @module Constants
 */

/**
 * Application constants
 * @type {Object}
 */
export const CONSTANTS = {
  MAX_COLUMNS: 12,
  MIN_COLSPAN: 2,
  DEFAULT_COLSPAN: 3,
  DEFAULT_SCREEN_SIZE: "desktop",
  ANIMATION_DURATION: 300,
  FEEDBACK_DISPLAY_TIME: 1500,
  DEBOUNCE_DELAY: 100,

  // CSS Classes
  CSS_CLASSES: {
    ACTIVE: "active",
    SUCCESS: "success-feedback",
    ERROR: "error-feedback",
    CLICK_FEEDBACK: "click-feedback",
  },

  // Aria Labels
  ARIA_LABELS: {
    ADD_CELL: "Add new grid cell",
    CLEAR_ALL: "Clear all grid cells",
    REMOVE_ITEM: "Remove grid item",
    RESIZE_ITEM: "Resize grid item",
  },

  // Screen Reader Messages
  SCREEN_READER: {
    ITEM_ADDED: "Grid item added",
    ITEM_REMOVED: "Grid item removed",
    GRID_CLEARED: "All grid items cleared",
    SCREEN_SIZE_CHANGED: "Screen size changed to",
  },
};
