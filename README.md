# CSS Grid Prototype

A modular, accessible CSS Grid prototype for building and previewing responsive, device-specific layouts. Vanilla HTML/JS/CSS with zero dependencies.

## Overview

This app lets you manage a dynamic grid of items (“cells”) and preview the result for Desktop, Tablet, and Mobile. It has a Manage mode for editing and a Preview mode that renders a purely static CSS view using container queries and data-driven CSS variables.

## Features

- Manage vs Preview modes
	- Manage: add/remove cells and rows, drag to move across columns/rows, resize horizontally (left/right) and vertically (top/bottom)
	- Preview: static, interaction-free rendering driven by CSS only
- Multi-row grid support: items have rowstart/rowspan; grid tracks total rows
- Drag-and-drop movement in 2D with snapping and visual ghost, plus validity preview
- Resizing on both sides (left/right) with cascading/nudging of neighbors; vertical resize (top/bottom)
- Device-specific layouts (Desktop/Tablet/Mobile)
	- Auto: fall back to a simple grid (2-col tablet, 1-col mobile)
	- Manual: maintain a separate layout state per device (start/colspan/rowstart/rowspan/order)
	- Union Preview: Preview mode shows the union of items across saved device states and hides/show items per-device
- Static CSS preview powered by CSS variables, data attributes, and container queries
- Accessibility first: keyboard navigation, ARIA live updates, high-contrast and reduced-motion support
- Modular architecture: clear separation across core, UI, and component modules

## How it works?

High level approach: every grid item is a “cell” representing an Apostrophe widget. The in-browser state can be translated to Apostrophe’s Layout widget options and the Layout Columns data in the DB. We manage the layout through CSS Grid by setting each item’s coordinates and spans via CSS variables. Preview rendering is pure CSS with no JavaScript logic required at runtime.

- Data model to Apostrophe mapping
	- Item fields: id, colstart, colspan, rowstart, rowspan, order
	- Per-device state: desktop baseline plus optional manual states for tablet and mobile
	- Apostrophe mapping: per-device options reflect each item’s coordinates/spans (and visibility) that correspond to Layout Columns data in the DB
- Static CSS rendering (Preview)
	- Per-item CSS variables are emitted as inline styles: --colstart, --colspan, --rowstart, --rowspan; plus prefixed per-device variants like --tablet-colstart, --mobile-rowspan
	- Root data attributes control auto/manual branches in CSS: data-tablet-auto="true|false", data-mobile-auto="true|false"
	- Visibility is conveyed with data-visible-desktop|tablet|mobile="true|false" attributes on each item in Preview
	- Container queries (to mimic our core preview feature, it would be Media queries) in `styles/components/preview.css` read wrapper width and root/device flags to statically render each device layout
- Manage mode vs Preview mode
	- Manage: JS updates state and mirrors it to inline CSS variables on the items so the grid updates live; non-default devices in Auto mode hide the editable grid (`#grid-container[data-auto="true"]`) to avoid editing a derived layout. A different logic will be used in Apostrophe - it should show the auto layout as a preview, but not allow editing until the user switches to Manual mode.
	- Preview: the DOM is rebuilt as a union of device states and only static CSS decides final placement/visibility, with no JS logic needed

In short: state → per-item CSS variables + per-device flags/visibility → static CSS decides the layout, which matches what Apostrophe can persist as widget options + columns data.

## Project Structure

```
css-grid-proto/
├── index.html                   # Main HTML entry
├── README.md                    # Documentation
├── docs/
│   └── dynamic-grid.md          # Notes and internal implementation plan
├── src/
│   ├── app.js                   # App entry
│   ├── config/
│   │   ├── constants.js         # Constants and ARIA labels
│   │   ├── grid-config.js       # Grid configuration
│   │   └── screen-sizes.js      # Device definitions
│   ├── core/
│   │   ├── event-bus.js         # App-wide events
│   │   ├── grid-state.js        # 2D state, device states, import/export
│   │   ├── grid-utils.js        # Helpers and stats
│   │   └── grid-validator.js    # Validations and previews
│   ├── ui/
│   │   ├── accessibility.js     # Screen reader announcements
│   │   ├── dom-manager.js       # DOM creation/updates; CSS var/data sync
│   │   ├── drag-drop-handler.js # Drag and move (2D)
│   │   ├── event-handlers.js    # UI event glue
│   │   ├── feedback.js          # Visual feedback
│   │   └── resize-handler.js    # Horizontal/vertical resizing + overlays
│   └── components/
│       ├── device-layout-controls.js # Device selector & auto/manual toggle
│       ├── grid-controls.js          # Add cell/row, clear all
│       ├── grid-status.js            # Used/remaining columns + rows
│       ├── resize-controls.js        # Buttons UI for precise resize
│       └── screen-size-controls.js   # Preview device buttons
└── styles/
		├── main.css                 # Aggregates all styles
		├── base/
		│   ├── reset.css
		│   ├── typography.css
		│   └── variables.css
		├── components/
		│   ├── buttons.css
		│   ├── controls.css
		│   ├── grid.css             # Grid container/items, overlay, handles
		│   └── preview.css          # Static Preview via container queries
		├── layout/
		│   ├── responsive.css
		│   └── screen-sizes.css     # Fallbacks for real viewport breakpoints
		└── utilities/
				├── accessibility.css
				└── animations.css
```

## Getting Started

### Installation

- This is a “vanilla” HTML/JS/CSS project with zero dependencies.
- Easiest way to run is the VS Code “Live Server” extension:
	1) Install the “Live Server” extension in VS Code
	2) Open this folder in VS Code
	3) Right-click `index.html` → “Open with Live Server”

Optional local servers (if you prefer):

```bash
# Python
python -m http.server 8000

# Node.js (http-server)
npx http-server

# PHP
php -S localhost:8000
```

Then open http://localhost:8000 in a browser.

### Usage

- Manage mode
	- Add Cell, Add Row, Clear All from Grid Management
	- Drag the move handle to reposition items across columns/rows
	- Resize using right/left handles; use top/bottom for vertical span
	- Switch the Device layout (Desktop/Tablet/Mobile) and choose Auto or Manual; Auto hides the editable grid for that device
- Preview mode
	- Toggle to Preview at the top; use device buttons to view Desktop/Tablet/Mobile
	- Rendering is CSS-only via container queries and per-device variables/attributes

### Keyboard and Accessibility

- Keyboard-friendly controls and focus styles
- Screen reader announcements for changes (item added, resized, moved, rows updated)
- High-contrast and reduced-motion support

## Architecture

- Core
	- GridState: items, rows, device states (auto/manual), import/export
	- GridValidator: placement, resize/move previews, screen size changes
	- GridUtils: statistics and helpers
- UI
	- DOMManager: DOM creation/updates, inline CSS variables/data attributes
	- GridResizeHandler / GridDragDropHandler: interactions with ghost/overlays
	- Accessibility/Feedback: a11y live region + visual feedback
- Components
	- Controls for grid, device layout, preview device switcher, item resize panel, and status

## Configuration

- `src/config/grid-config.js`: totalColumns, ID generation
- `src/config/screen-sizes.js`: device labels and widths
- `src/config/constants.js`: constants, ARIA labels, class names

## Browser Support

- Chrome 61+
- Firefox 60+
- Safari 10.1+
- Edge 16+

## Development

When running on localhost, a debug helper is available:

```javascript
// Access debug utilities
window.debugGrid.log()          // Show grid items in table
window.debugGrid.stats()        // Get grid statistics
window.debugGrid.export()       // Export current state
window.debugGrid.reset()        // Reset to initial state
```

## License

This project is provided as-is for educational and demonstration purposes.

