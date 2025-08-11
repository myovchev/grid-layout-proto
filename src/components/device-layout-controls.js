/**
 * Device Layout Controls Component
 *
 * UI for selecting active device layout (independent of preview) and toggling auto-layout per device.
 */
import { screenSizes } from "../config/screen-sizes.js";
import { CONSTANTS } from "../config/constants.js";
import { EVENTS } from "../core/event-bus.js";

export class DeviceLayoutControls {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.screenSizes = screenSizes;
    this.defaultDevice = CONSTANTS.DEFAULT_SCREEN_SIZE || "desktop";
    this.currentDevice = this.defaultDevice;

    // DOM refs (created on init if missing)
    this.container = document.querySelector(".device-layout-controls");
    this.selectEl = document.getElementById("device-layout-select");
    this.autoWrapper = document.querySelector(".device-auto-wrapper");
    this.autoCheckbox = document.getElementById("device-auto-layout");

    this._ensureDOM();
    this._bind();
    this._setupStateListeners();
  }

  _ensureDOM() {
    // Create container if not present under .grid-controls
    if (!this.container) {
      const host = document.querySelector(".grid-controls");
      const after = host?.querySelector(".grid-actions");
      const div = document.createElement("div");
      div.className = "device-layout-controls";
      div.innerHTML = `
        <div class="device-layout-row">
          <label for="device-layout-select" class="device-label">Device layout</label>
          <select id="device-layout-select" class="device-select" aria-label="Select device layout"></select>
          <label class="device-auto-wrapper" style="display:none;">
            <input type="checkbox" id="device-auto-layout" checked>
            <span>Use Auto Layout</span>
          </label>
        </div>
      `;
      if (after && after.parentElement) {
        after.insertAdjacentElement("afterend", div);
      } else if (host) {
        host.appendChild(div);
      } else {
        document.body.appendChild(div);
      }
      this.container = div;
      this.selectEl = div.querySelector("#device-layout-select");
      this.autoWrapper = div.querySelector(".device-auto-wrapper");
      this.autoCheckbox = div.querySelector("#device-auto-layout");
    }

    // Populate select
    if (this.selectEl && this.selectEl.options.length === 0) {
      Object.values(this.screenSizes).forEach((cfg) => {
        const opt = document.createElement("option");
        opt.value = cfg.name;
        opt.textContent = cfg.label;
        this.selectEl.appendChild(opt);
      });
      this.selectEl.value = this.currentDevice;
    }

    // Default visibility of auto controls (hidden for default)
    this._updateAutoVisibility();
  }

  _bind() {
    if (this.selectEl) {
      this.selectEl.addEventListener("change", () => {
        const newDevice = this.selectEl.value;
        this.currentDevice = newDevice;
        this._updateAutoVisibility();
        this.eventBus.emit(EVENTS.USER_CHANGE_DEVICE_LAYOUT, { device: newDevice });
      });
    }
    if (this.autoCheckbox) {
      this.autoCheckbox.addEventListener("change", () => {
        const device = this.currentDevice;
        const enabled = !!this.autoCheckbox.checked;
        this.eventBus.emit(EVENTS.USER_TOGGLE_DEVICE_AUTO_LAYOUT, { device, enabled });
      });
    }
  }

  _setupStateListeners() {
    // When device layout changes from app side, reflect UI
    this.eventBus.on(EVENTS.DEVICE_LAYOUT_CHANGED, ({ device, isDefault, autoEnabled }) => {
      this.currentDevice = device;
      if (this.selectEl && this.selectEl.value !== device) this.selectEl.value = device;
      this._updateAutoVisibility(isDefault);
      if (!isDefault && this.autoCheckbox && typeof autoEnabled === "boolean") {
        this.autoCheckbox.checked = autoEnabled;
      }
    });
  }

  _updateAutoVisibility(isDefaultParam) {
    const isDefault = typeof isDefaultParam === "boolean" ? isDefaultParam : (this.currentDevice === this.defaultDevice);
    if (this.autoWrapper) {
      this.autoWrapper.style.display = isDefault ? "none" : "inline-flex";
    }
  }

  init() {
    // no-op; constructed already built DOM and listeners
  }

  reset() {
    this.currentDevice = this.defaultDevice;
    if (this.selectEl) this.selectEl.value = this.defaultDevice;
    this._updateAutoVisibility(true);
    if (this.autoCheckbox) this.autoCheckbox.checked = true;
  }

  destroy() {
    this.container = null;
    this.selectEl = null;
    this.autoWrapper = null;
    this.autoCheckbox = null;
    this.eventBus = null;
  }
}
