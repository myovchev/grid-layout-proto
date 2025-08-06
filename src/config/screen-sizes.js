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
    name: "Desktop",
    width: "100%",
    maxWidth: "none",
    label: "Desktop",
  },
  "small-desktop": {
    name: "Small Desktop",
    width: "1200px",
    maxWidth: "1200px",
    label: "Small Desktop (1200px)",
  },
  tablet: {
    name: "Tablet",
    width: "1000px",
    maxWidth: "1000px",
    label: "Tablet (1000px)",
  },
  mobile: {
    name: "Mobile",
    width: "480px",
    maxWidth: "480px",
    label: "Mobile (480px)",
  },
};
