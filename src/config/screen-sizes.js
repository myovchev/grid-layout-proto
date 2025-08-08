/**
 * Screen Size Configuration Module
 *
 * Contains configuration for different screen size preview modes
 * @module ScreenSizes
 */

/**
 * Screen size configurations for responsive preview
 * @type {Object}
 */
export const screenSizes = {
  desktop: {
    name: "desktop",
    width: "100%",
    maxWidth: "none",
    label: "Desktop",
  },
  tablet: {
    name: "tablet",
    width: "1000px",
    maxWidth: "1000px",
    label: "Tablet",
  },
  mobile: {
    name: "mobile",
    width: "480px",
    maxWidth: "480px",
    label: "Mobile",
  },
};
