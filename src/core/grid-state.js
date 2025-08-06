/**
 * Grid State Management Module
 *
 * Manages the state of grid items including adding, removing, updating, and validating
 * @module GridState
 */

import { gridConfig } from "../config/grid-config.js";

/**
 * Enhanced Grid State Management Class
 */
export class GridState {
  constructor() {
    this.items = [];
    this.nextInternalId = 1; // Internal counter for debugging
    this.currentScreenSize = "desktop";
  }

  /**
   * Get maximum columns from configuration
   * @returns {number} Maximum number of columns
   */
  get maxColumns() {
    return gridConfig.totalColumns;
  }

  /**
   * Calculate total columns currently used
   * @returns {number} Number of columns in use
   */
  get usedColumns() {
    return this.items.reduce((total, item) => total + item.colspan, 0);
  }

  /**
   * Calculate remaining available columns
   * @returns {number} Number of available columns
   */
  get remainingColumns() {
    return this.maxColumns - this.usedColumns;
  }

  /**
   * Get total number of items
   * @returns {number} Total item count
   */
  get totalItems() {
    return this.items.length;
  }

  /**
   * Add a new item to the grid
   * @param {number} colspan - Number of columns the item should span
   * @returns {Object} The created item
   * @throws {Error} If item cannot be added
   */
  addItem(colspan = 1) {
    if (!this.canAddItem(colspan)) {
      throw new Error(
        `Cannot add item with colspan ${colspan}: insufficient space`
      );
    }

    const newItem = {
      id: gridConfig.generateId(), // Use random generated ID
      internalId: this.nextInternalId++, // Keep internal counter for debugging
      colspan: colspan,
      order: this.items.length,
      position: this.items.length, // Auto-calculated position
      created: Date.now(),
    };

    this.items.push(newItem);
    console.log(`Added item to state:`, newItem);
    return newItem;
  }

  /**
   * Remove an item from the grid
   * @param {string} id - ID of the item to remove
   * @returns {Object} The removed item
   * @throws {Error} If item is not found
   */
  removeItem(id) {
    const index = this.items.findIndex((item) => item.id === id);
    if (index === -1) {
      throw new Error(`Item with id ${id} not found`);
    }

    const removedItem = this.items.splice(index, 1)[0];
    this.reorderItems();
    console.log(`Removed item from state:`, removedItem);
    return removedItem;
  }

  /**
   * Update properties of an existing item
   * @param {string} id - ID of the item to update
   * @param {Object} properties - Properties to update
   * @returns {Object} The updated item
   * @throws {Error} If item is not found or update is invalid
   */
  updateItem(id, properties) {
    const item = this.getItem(id);
    if (!item) {
      throw new Error(`Item with id ${id} not found`);
    }

    // Validate colspan if it's being updated
    if (properties.colspan !== undefined) {
      const currentColspan = item.colspan;
      const newColspan = properties.colspan;
      const columnDifference = newColspan - currentColspan;

      if (columnDifference > 0 && columnDifference > this.remainingColumns) {
        throw new Error(
          `Cannot resize: would exceed maximum columns by ${
            columnDifference - this.remainingColumns
          }`
        );
      }

      if (newColspan < 1) {
        throw new Error("Colspan must be at least 1");
      }

      if (newColspan > this.maxColumns) {
        throw new Error(`Colspan cannot exceed ${this.maxColumns}`);
      }
    }

    Object.assign(item, properties);
    console.log(`Updated item in state:`, item);
    return item;
  }

  /**
   * Move an item to a new position
   * @param {string} id - ID of the item to move
   * @param {number} newPosition - New position index
   * @returns {Object} The moved item
   * @throws {Error} If item is not found
   */
  moveItem(id, newPosition) {
    const item = this.getItem(id);
    if (!item) {
      throw new Error(`Item with id ${id} not found`);
    }

    // Remove item from current position
    const currentIndex = this.items.findIndex((i) => i.id === id);
    this.items.splice(currentIndex, 1);

    // Insert at new position (clamp to valid range)
    const clampedPosition = Math.max(
      0,
      Math.min(newPosition, this.items.length)
    );
    this.items.splice(clampedPosition, 0, item);

    this.reorderItems();
    console.log(`Moved item ${id} to position ${clampedPosition}`);
    return item;
  }

  /**
   * Get an item by ID
   * @param {string} id - ID of the item to find
   * @returns {Object|undefined} The item or undefined if not found
   */
  getItem(id) {
    return this.items.find((item) => item.id === id);
  }

  /**
   * Clear all items from the grid
   * @returns {number} Number of items that were cleared
   */
  clearAll() {
    const clearedCount = this.items.length;
    this.items = [];
    this.nextInternalId = 1; // Reset internal counter
    console.log(`Cleared all ${clearedCount} items from state`);
    return clearedCount;
  }

  /**
   * Reorder items and update their position/order properties
   */
  reorderItems() {
    this.items.forEach((item, index) => {
      item.order = index;
      item.position = index;
    });
  }

  /**
   * Check if an item with given colspan can be added
   * @param {number} colspan - Number of columns the item would span
   * @returns {boolean} True if item can be added
   */
  canAddItem(colspan = 1) {
    return (
      colspan <= this.remainingColumns &&
      colspan >= 1 &&
      colspan <= this.maxColumns
    );
  }

  /**
   * Validate current grid constraints
   * @returns {boolean} True if constraints are valid
   * @throws {Error} If constraints are violated
   */
  validateGridConstraints() {
    const totalColumns = this.usedColumns;
    if (totalColumns > this.maxColumns) {
      throw new Error(
        `Grid constraint violation: ${totalColumns} columns used, maximum is ${this.maxColumns}`
      );
    }
    return true;
  }

  /**
   * Export current state for debugging/persistence
   * @returns {Object} Serialized state object
   */
  exportState() {
    return {
      items: JSON.parse(JSON.stringify(this.items)),
      nextInternalId: this.nextInternalId,
      maxColumns: this.maxColumns,
      currentScreenSize: this.currentScreenSize,
      usedColumns: this.usedColumns,
      remainingColumns: this.remainingColumns,
      totalItems: this.totalItems,
      timestamp: Date.now(),
      config: { ...gridConfig },
    };
  }

  /**
   * Import state from external source
   * @param {Object} state - State object to import
   */
  importState(state) {
    this.items = state.items || [];
    this.nextInternalId = state.nextInternalId || 1;
    this.currentScreenSize = state.currentScreenSize || "desktop";
    // Update grid config if provided
    if (state.config && state.config.totalColumns) {
      gridConfig.totalColumns = state.config.totalColumns;
    }
    this.validateGridConstraints();
    console.log("Imported grid state:", this.exportState());
  }
}
