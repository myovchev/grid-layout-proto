/**
 * Event Bus Module
 *
 * Centralized event system for application-wide communication
 * @module EventBus
 */

/**
 * Simple event bus for decoupled communication between modules
 */
export class EventBus {
  constructor() {
    this.events = new Map();
  }

  /**
   * Subscribe to an event
   * @param {string} event - Event name
   * @param {Function} callback - Callback function
   * @returns {Function} Unsubscribe function
   */
  on(event, callback) {
    if (!this.events.has(event)) {
      this.events.set(event, new Set());
    }

    this.events.get(event).add(callback);

    // Return unsubscribe function
    return () => this.off(event, callback);
  }

  /**
   * Unsubscribe from an event
   * @param {string} event - Event name
   * @param {Function} callback - Callback function
   */
  off(event, callback) {
    const callbacks = this.events.get(event);
    if (callbacks) {
      callbacks.delete(callback);
      if (callbacks.size === 0) {
        this.events.delete(event);
      }
    }
  }

  /**
   * Emit an event
   * @param {string} event - Event name
   * @param {*} data - Event data
   */
  emit(event, data) {
    const callbacks = this.events.get(event);
    if (callbacks) {
      callbacks.forEach((callback) => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in event callback for '${event}':`, error);
        }
      });
    }
  }

  /**
   * Clear all event listeners
   */
  clear() {
    this.events.clear();
  }

  /**
   * Get debug info about registered events
   * @returns {Object} Debug information
   */
  getDebugInfo() {
    const info = {};
    this.events.forEach((callbacks, event) => {
      info[event] = callbacks.size;
    });
    return info;
  }
}

/**
 * Event constants for type safety and consistency
 */
export const EVENTS = {
  // Grid state events
  GRID_STATE_CHANGED: "grid:state:changed",
  GRID_ITEM_ADDED: "grid:item:added",
  GRID_ITEM_REMOVED: "grid:item:removed",
  GRID_CLEARED: "grid:cleared",

  // Screen size events
  SCREEN_SIZE_CHANGED: "screen:size:changed",

  // UI events
  BUTTON_STATE_UPDATE_NEEDED: "ui:button:update",
  STATUS_UPDATE_NEEDED: "ui:status:update",

  // User actions
  USER_ADD_CELL: "user:add:cell",
  USER_CLEAR_ALL: "user:clear:all",
  USER_REMOVE_ITEM: "user:remove:item",
  USER_CHANGE_SCREEN_SIZE: "user:change:screen:size",
  USER_RESIZE_START: "user:resize:start",
  USER_RESIZE_MOVE: "user:resize:move",
  USER_RESIZE_END: "user:resize:end",
  // Vertical-specific (optional payload axis: 'y')
  USER_RESIZE_VERTICAL_START: "user:resize:vertical:start",
  USER_RESIZE_VERTICAL_MOVE: "user:resize:vertical:move",
  USER_RESIZE_VERTICAL_END: "user:resize:vertical:end",

  // Grid item events
  GRID_ITEM_UPDATED: "grid:item:updated",

  // Drag & drop (movement)
  USER_DRAG_START: "user:drag:start",
  USER_DRAG_MOVE: "user:drag:move",
  USER_DRAG_END: "user:drag:end",
  GRID_ITEM_MOVED: "grid:item:moved",
  GRID_LAYOUT_CHANGED: "grid:layout:changed",
  DRAG_PREVIEW_UPDATED: "drag:preview:updated",

  // Rows management
  USER_ADD_ROW: "user:add:row",
  GRID_ROW_ADDED: "grid:row:added",
  GRID_ROWS_CHANGED: "grid:rows:changed",

  // Device layout (per-breakpoint) management
  USER_CHANGE_DEVICE_LAYOUT: "user:change:device:layout",
  USER_TOGGLE_DEVICE_AUTO_LAYOUT: "user:toggle:device:auto",
  DEVICE_LAYOUT_CHANGED: "device:layout:changed",
};
