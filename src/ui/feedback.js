/**
 * Visual Feedback Module
 *
 * Handles visual feedback for user interactions
 * @module Feedback
 */

import { CONSTANTS } from "../config/constants.js";

/**
 * Visual feedback functions
 */
export const Feedback = {
  /**
   * Show click feedback on an element
   * @param {HTMLElement} element - Element to show feedback on
   */
  showClickFeedback(element) {
    if (!element) return;

    element.classList.add(CONSTANTS.CSS_CLASSES.CLICK_FEEDBACK);

    setTimeout(() => {
      element.classList.remove(CONSTANTS.CSS_CLASSES.CLICK_FEEDBACK);
    }, CONSTANTS.ANIMATION_DURATION);
  },

  /**
   * Show success feedback on a button
   * @param {HTMLElement} button - Button element
   * @param {string} message - Optional success message
   */
  showSuccessFeedback(button, message = null) {
    if (!button) return;

    // Store original content
    const originalContent = button.innerHTML;
    const originalDisabled = button.disabled;

    // Add success class and update content
    button.classList.add(CONSTANTS.CSS_CLASSES.SUCCESS);
    button.disabled = true;

    if (message) {
      button.innerHTML = `<span class="btn-icon">✓</span>${message}`;
    } else {
      // Just add checkmark to existing content
      const icon = button.querySelector(".btn-icon");
      if (icon) {
        icon.textContent = "✓";
      }
    }

    // Reset after delay
    setTimeout(() => {
      button.classList.remove(CONSTANTS.CSS_CLASSES.SUCCESS);
      button.innerHTML = originalContent;
      button.disabled = originalDisabled;
    }, CONSTANTS.FEEDBACK_DISPLAY_TIME);
  },

  /**
   * Show error feedback on a button
   * @param {HTMLElement} button - Button element
   * @param {string} message - Error message to display
   */
  showErrorFeedback(button, message) {
    if (!button) return;

    // Store original content
    const originalContent = button.innerHTML;
    const originalDisabled = button.disabled;

    // Add error class and update content
    button.classList.add(CONSTANTS.CSS_CLASSES.ERROR);
    button.disabled = true;

    // Update button content with error message
    button.innerHTML = `<span class="btn-icon">!</span>${message}`;

    // Reset after delay
    setTimeout(() => {
      button.classList.remove(CONSTANTS.CSS_CLASSES.ERROR);
      button.innerHTML = originalContent;
      button.disabled = originalDisabled;
    }, CONSTANTS.FEEDBACK_DISPLAY_TIME);
  },

  /**
   * Show loading state on a button
   * @param {HTMLElement} button - Button element
   * @param {string} message - Loading message
   * @returns {Function} Function to hide loading state
   */
  showLoadingFeedback(button, message = "Loading...") {
    if (!button) return () => {};

    // Store original content
    const originalContent = button.innerHTML;
    const originalDisabled = button.disabled;

    // Add loading class and update content
    button.classList.add("loading");
    button.disabled = true;
    button.innerHTML = `<span class="btn-icon spinner">⟳</span>${message}`;

    // Return function to hide loading state
    return () => {
      button.classList.remove("loading");
      button.innerHTML = originalContent;
      button.disabled = originalDisabled;
    };
  },

  /**
   * Show tooltip feedback
   * @param {HTMLElement} element - Element to show tooltip on
   * @param {string} message - Tooltip message
   * @param {number} duration - Display duration in milliseconds
   */
  showTooltip(element, message, duration = 2000) {
    if (!element) return;

    // Remove existing tooltip
    const existingTooltip = element.querySelector(".tooltip");
    if (existingTooltip) {
      existingTooltip.remove();
    }

    // Create tooltip element
    const tooltip = document.createElement("div");
    tooltip.className = "tooltip";
    tooltip.textContent = message;
    tooltip.setAttribute("role", "tooltip");

    // Position tooltip
    element.style.position = "relative";
    element.appendChild(tooltip);

    // Auto-remove tooltip
    setTimeout(() => {
      if (tooltip.parentNode) {
        tooltip.remove();
      }
    }, duration);
  },

  /**
   * Show notification banner
   * @param {string} message - Notification message
   * @param {string} type - Notification type ('success', 'error', 'info', 'warning')
   * @param {number} duration - Display duration in milliseconds
   */
  showNotification(message, type = "info", duration = 3000) {
    // Remove existing notification
    const existingNotification = document.querySelector(".notification-banner");
    if (existingNotification) {
      existingNotification.remove();
    }

    // Create notification element
    const notification = document.createElement("div");
    notification.className = `notification-banner notification-${type}`;
    notification.setAttribute("role", "alert");
    notification.setAttribute("aria-live", "polite");

    // Add close button
    const closeButton = document.createElement("button");
    closeButton.className = "notification-close";
    closeButton.innerHTML = "×";
    closeButton.setAttribute("aria-label", "Close notification");
    closeButton.addEventListener("click", () => notification.remove());

    // Add message
    const messageElement = document.createElement("span");
    messageElement.textContent = message;

    notification.appendChild(messageElement);
    notification.appendChild(closeButton);

    // Add to page
    document.body.appendChild(notification);

    // Auto-remove notification
    setTimeout(() => {
      if (notification.parentNode) {
        notification.remove();
      }
    }, duration);
  },

  /**
   * Highlight element temporarily
   * @param {HTMLElement} element - Element to highlight
   * @param {string} highlightClass - CSS class for highlighting
   * @param {number} duration - Highlight duration in milliseconds
   */
  highlightElement(element, highlightClass = "highlighted", duration = 1000) {
    if (!element) return;

    element.classList.add(highlightClass);

    setTimeout(() => {
      element.classList.remove(highlightClass);
    }, duration);
  },

  /**
   * Pulse element to draw attention
   * @param {HTMLElement} element - Element to pulse
   * @param {number} pulses - Number of pulses
   */
  pulseElement(element, pulses = 3) {
    if (!element) return;

    let pulseCount = 0;
    const pulseInterval = setInterval(() => {
      element.classList.add("pulse");

      setTimeout(() => {
        element.classList.remove("pulse");
      }, 200);

      pulseCount++;
      if (pulseCount >= pulses) {
        clearInterval(pulseInterval);
      }
    }, 400);
  },

  /**
   * Shake element to indicate error
   * @param {HTMLElement} element - Element to shake
   */
  shakeElement(element) {
    if (!element) return;

    element.classList.add("shake");

    setTimeout(() => {
      element.classList.remove("shake");
    }, 600);
  },

  /**
   * Bounce element to indicate success
   * @param {HTMLElement} element - Element to bounce
   */
  bounceElement(element) {
    if (!element) return;

    element.classList.add("bounce");

    setTimeout(() => {
      element.classList.remove("bounce");
    }, 600);
  },

  /**
   * Show progress indicator
   * @param {HTMLElement} container - Container for progress indicator
   * @param {number} progress - Progress percentage (0-100)
   */
  showProgress(container, progress) {
    if (!container) return;

    let progressBar = container.querySelector(".progress-bar");

    if (!progressBar) {
      progressBar = document.createElement("div");
      progressBar.className = "progress-bar";
      progressBar.setAttribute("role", "progressbar");
      progressBar.setAttribute("aria-valuemin", "0");
      progressBar.setAttribute("aria-valuemax", "100");

      const progressFill = document.createElement("div");
      progressFill.className = "progress-fill";
      progressBar.appendChild(progressFill);

      container.appendChild(progressBar);
    }

    const progressFill = progressBar.querySelector(".progress-fill");
    const clampedProgress = Math.max(0, Math.min(100, progress));

    progressFill.style.width = `${clampedProgress}%`;
    progressBar.setAttribute("aria-valuenow", clampedProgress);
  },

  /**
   * Hide progress indicator
   * @param {HTMLElement} container - Container with progress indicator
   */
  hideProgress(container) {
    if (!container) return;

    const progressBar = container.querySelector(".progress-bar");
    if (progressBar) {
      progressBar.remove();
    }
  },
};
