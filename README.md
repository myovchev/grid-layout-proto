# CSS Grid Prototype

A modular, accessible CSS Grid prototype application for building and previewing responsive grid layouts.

## Overview

This application provides an interactive interface for creating CSS Grid layouts with real-time preview across different screen sizes. It features a fully modular architecture with separation of concerns, comprehensive accessibility support, and responsive design capabilities.

## Features

- **Interactive Grid Building**: Add and remove grid cells with automatic layout management
- **Multi-Screen Preview**: Preview layouts across Desktop, Small Desktop, Tablet, and Mobile views
- **Accessibility First**: Comprehensive screen reader support, keyboard navigation, and WCAG compliance
- **Modular Architecture**: Clean separation of concerns with dedicated modules for state, validation, UI, and components
- **Responsive Design**: Automatic layout adjustments for different screen sizes
- **Real-time Feedback**: Visual and auditory feedback for all user interactions

## Project Structure

```
css-grid-proto/
├── index.html                    # Main HTML entry point
├── README.md                     # Project documentation
├── docs/                         # Documentation files
│   ├── app-structure.md         # Application architecture documentation
│   └── dynamic-grid.md          # Development plan documentation
├── src/                         # Source code
│   ├── config/                  # Configuration files
│   │   ├── grid-config.js       # Grid configuration object
│   │   ├── screen-sizes.js      # Screen size definitions
│   │   └── constants.js         # Application constants
│   ├── core/                    # Core functionality modules
│   │   ├── grid-state.js        # Grid state management
│   │   ├── grid-validator.js    # Grid validation logic
│   │   └── grid-utils.js        # Utility functions
│   ├── ui/                      # User interface modules
│   │   ├── dom-manager.js       # DOM manipulation
│   │   ├── event-handlers.js    # Event handling
│   │   ├── feedback.js          # Visual feedback functions
│   │   └── accessibility.js    # Screen reader announcements
│   ├── components/              # UI component modules
│   │   ├── grid-controls.js     # Grid management controls
│   │   ├── screen-size-controls.js # Screen size preview controls
│   │   └── grid-status.js       # Status display component
│   └── app.js                   # Main application entry point
├── styles/                      # CSS files
│   ├── base/                    # Base styles
│   │   ├── reset.css           # CSS reset
│   │   ├── typography.css      # Typography styles
│   │   └── variables.css       # CSS custom properties
│   ├── components/             # Component-specific styles
│   │   ├── controls.css        # Control panel styles
│   │   ├── grid.css           # Grid layout styles
│   │   ├── buttons.css        # Button styles
│   │   └── preview.css        # Preview wrapper styles
│   ├── layout/                 # Layout-specific styles
│   │   ├── responsive.css      # Responsive breakpoints
│   │   └── screen-sizes.css    # Screen size preview modes
│   ├── utilities/              # Utility classes
│   │   ├── accessibility.css   # Screen reader utilities
│   │   └── animations.css      # Animation classes
│   └── main.css               # Main stylesheet (imports all)
└── app.css                     # Legacy CSS file (can be removed)
└── app.js                      # Legacy JS file (can be removed)
```

## Getting Started

### Prerequisites

- Modern web browser with ES6 module support
- Local web server (for module loading)

### Installation

1. Clone or download the project files
2. Serve the project using a local web server:

```bash
# Using Python
python -m http.server 8000

# Using Node.js (http-server)
npx http-server

# Using PHP
php -S localhost:8000
```

3. Open `http://localhost:8000` in your browser

### Usage

#### Basic Operations

- **Add Cell**: Click the "Add Cell" button to add a new grid item
- **Clear All**: Click "Clear All" to remove all grid items
- **Screen Size Preview**: Use the screen size buttons to preview how your grid looks on different devices

#### Keyboard Shortcuts

- `A` - Add new grid cell
- `C` - Clear all cells
- `1` - Switch to Desktop view
- `2` - Switch to Small Desktop view
- `3` - Switch to Tablet view
- `4` - Switch to Mobile view
- `?` - Show keyboard shortcuts help

#### Accessibility Features

- Full keyboard navigation support
- Screen reader announcements for all actions
- High contrast mode support
- Reduced motion preferences respected
- Skip links for improved navigation
- ARIA labels and live regions

## Architecture

### Core Modules

- **GridState**: Manages the state of grid items including adding, removing, and updating
- **GridValidator**: Handles validation logic for grid operations and layout constraints
- **GridUtils**: Contains utility functions for grid operations and calculations

### UI Modules

- **DOMManager**: Handles DOM manipulation and element creation for the grid
- **EventHandlers**: Manages all user interactions and events
- **Feedback**: Provides visual feedback for user interactions
- **Accessibility**: Handles screen reader announcements and accessibility features

### Components

- **GridControls**: Manages grid control functionality (Add Cell, Clear All buttons)
- **ScreenSizeControls**: Manages screen size preview controls
- **GridStatus**: Manages grid status display (columns used/remaining)

## Configuration

### Grid Configuration

Edit `src/config/grid-config.js` to modify:
- Total number of columns (default: 12)
- ID generation method
- Validation rules

### Screen Sizes

Edit `src/config/screen-sizes.js` to modify:
- Available screen size presets
- Screen size labels and dimensions
- Preview configurations

### Constants

Edit `src/config/constants.js` to modify:
- Application constants
- CSS class names
- ARIA labels
- Animation durations

## Browser Support

- Chrome 61+
- Firefox 60+
- Safari 10.1+
- Edge 16+

## Development

### Debug Mode

When running on localhost, a debug helper is available:

```javascript
// Access debug utilities
window.debugGrid.log()          // Show grid items in table
window.debugGrid.stats()        // Get grid statistics
window.debugGrid.export()       // Export current state
window.debugGrid.reset()        // Reset to initial state
```

### Extending the Application

The modular architecture makes it easy to extend functionality:

1. **Adding new components**: Create new files in `src/components/`
2. **Adding new utilities**: Add functions to `src/core/grid-utils.js`
3. **Modifying styling**: Edit relevant CSS files in `styles/`
4. **Adding new screen sizes**: Update `src/config/screen-sizes.js`

## Testing

The application includes comprehensive error handling and validation:

- Grid constraint validation
- Screen size change validation
- DOM element validation
- State consistency checks

## Performance

- ES6 modules for efficient loading
- CSS custom properties for dynamic theming
- Optimized animations with `will-change` and GPU acceleration
- Responsive to `prefers-reduced-motion` for better accessibility

## Contributing

1. Ensure new code follows the established module patterns
2. Add JSDoc comments for all public methods
3. Update relevant CSS files for styling changes
4. Test accessibility features with screen readers
5. Verify responsive behavior across different screen sizes

## License

This project is provided as-is for educational and demonstration purposes.

## Changelog

### Version 2.0.0 (Current)
- Complete refactoring to modular architecture
- Enhanced accessibility support
- Comprehensive CSS restructuring
- Improved error handling and validation
- Added keyboard shortcuts
- Better responsive design

### Version 1.0.0 (Legacy)
- Initial monolithic implementation
- Basic grid functionality
- Simple screen size preview
