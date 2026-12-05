/**
 * Classic Macro Bar
 *
 * Gives the v14 Hotbar the v12 look: the caret and Macro Directory buttons on the left, a joined row of square macro
 * slots with the number key in the top right corner, and the lock and page controls in dark boxes on the right. The
 * caret slides the macro slots away and back, as in v12.
 *
 * Ported from v12.323 `client/apps/hud/hotbar.js`, `templates/hud/hotbar.html` and the `#hotbar` rules of
 * `public/css/style.css`, onto v14's ApplicationV2 Hotbar. Everything else is v14's: the slots keep v14's actions,
 * context menu, drag and drop and API, so other modules and the number keys work as before.
 *
 * v14 differences that are kept on purpose:
 * - v14 added Mute, Main Menu and Clear Hotbar buttons. They are kept, in a third v12-style box.
 * - v14 hides its hotbar when the UI fades; the v12 bar is always shown.
 *
 * As in v12, the bar sits at the bottom left, just right of the players list (see #fitPosition).
 */

import {MODULE_ID} from "../constants.mjs";

export const KEY = "macroBar";
export const PREVIEW = "macro-bar";

/** jQuery's default "swing" easing, used by v12's slideUp/slideDown. */
const SWING = "cubic-bezier(0.37, 0, 0.63, 1)";

/** v12's space between the players list and the bar (#players' right margin), in unscaled pixels. */
const PLAYERS_GAP = 5;

class ClassicHotbar extends foundry.applications.ui.Hotbar {

  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ["classic-hotbar"],
    actions: {
      toggleBar: ClassicHotbar.#onToggleBar,
      macroDirectory: ClassicHotbar.#onMacroDirectory
    }
  };

  /** @override */
  static PARTS = {
    hotbar: {
      root: true,
      template: `modules/${MODULE_ID}/templates/macro-bar.hbs`
    }
  };

  /**
   * Whether the macro slots are collapsed (same name as v12).
   * @type {boolean}
   */
  _collapsed = false;

  /** The running slide animation, if any. */
  #sliding = null;

  /* -------------------------------------------- */

  /**
   * Drop v14's "faded-ui" class, which DEFAULT_OPTIONS would otherwise inherit.
   * @override
   */
  _initializeApplicationOptions(options) {
    const applicationOptions = super._initializeApplicationOptions(options);
    applicationOptions.classes = applicationOptions.classes.filter(c => c !== "faded-ui");
    return applicationOptions;
  }

  /* -------------------------------------------- */

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.collapsed = this._collapsed;
    return context;
  }

  /* -------------------------------------------- */

  /** @override */
  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    this.element.dataset.tooltipDirection = "UP";

    // Keep the bar beside the players list. The list's position changes with the window size and the UI scale
    // (a style change on the body), and its box is replaced whenever it re-renders.
    const fit = () => this.#fitPosition();
    window.addEventListener("resize", fit);
    new MutationObserver(fit).observe(document.body, {attributes: true, attributeFilter: ["style"]});
    Hooks.on("renderPlayers", fit);
  }

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options);
    this.#fitPosition();
  }

  /* -------------------------------------------- */

  /**
   * Place the bar where v12 had it: at the bottom left of the middle column, which in v12 began just right of the
   * players list (#players had a 5px right margin and the bar sat at the column's left edge), with its bottom level
   * with the list's bottom. v14 centers the bar in a middle column that starts at 20% of the screen width, and its
   * players list sits in the left column, so the offset is measured. #ui-middle is scaled by --ui-scale, so screen
   * distances are divided by it.
   */
  #fitPosition() {
    const bar = this.element;
    const parent = bar?.parentElement;
    if ( !bar?.isConnected || !parent ) return;
    const boxes = ["players-active", "players-inactive"].map(id => document.getElementById(id))
      .filter(el => el && el.offsetParent).map(el => el.getBoundingClientRect());
    if ( !boxes.length ) {
      const column = document.getElementById("ui-left-column-1");
      if ( column ) boxes.push(column.getBoundingClientRect());
    }
    if ( !boxes.length ) return;
    const scale = Number(getComputedStyle(document.body).getPropertyValue("--ui-scale")) || 1;
    const right = Math.max(...boxes.map(b => b.right));
    const bottom = Math.max(...boxes.map(b => b.bottom));
    const area = parent.getBoundingClientRect();
    bar.style.marginLeft = `${Math.round(((right - area.left) / scale) + PLAYERS_GAP)}px`;
    bar.style.marginBottom = `${Math.max(Math.round((area.bottom - bottom) / scale), 0)}px`;
  }

  /* -------------------------------------------- */

  /**
   * Also mark the whole bar as locked, which v12 showed with an orange border around the macro slots.
   * @override
   */
  _updateToggles() {
    super._updateToggles();
    this.element.classList.toggle("locked", this.locked);
  }

  /* -------------------------------------------- */
  /*  Collapse and Expand                         */
  /* -------------------------------------------- */

  /**
   * Collapse the bar, sliding the macro slots away. v14 deprecated this; v12 had it.
   * @override
   */
  async collapse() {
    if ( this._collapsed ) return true;
    return this.#slide(true);
  }

  /**
   * Expand the bar, sliding the macro slots back.
   * @override
   */
  async expand() {
    if ( !this._collapsed ) return true;
    return this.#slide(false);
  }

  /* -------------------------------------------- */

  /**
   * v12's 200ms jQuery slideUp/slideDown of #action-bar, then the collapsed class and caret swap.
   * @param {boolean} collapse
   * @returns {Promise<boolean>}
   */
  async #slide(collapse) {
    if ( this.#sliding ) return this.#sliding;
    this.#sliding = (async () => {
      const bar = this.element?.querySelector("#action-bar");
      if ( bar ) {
        if ( !collapse ) bar.style.display = "flex";  // Shown during the slide, before .collapsed is removed
        const height = bar.scrollHeight;
        bar.style.overflow = "hidden";
        const frames = [{height: `${height}px`}, {height: "0px"}];
        if ( !collapse ) frames.reverse();
        try {
          await bar.animate(frames, {duration: 200, easing: SWING}).finished;
        } catch {}  // Cancelled by a re-render
        bar.style.overflow = "";
        bar.style.display = "";
      }
      this._collapsed = collapse;
      bar?.classList.toggle("collapsed", collapse);
      const icon = this.element?.querySelector("#bar-toggle");
      icon?.classList.toggle("fa-caret-down", !collapse);
      icon?.classList.toggle("fa-caret-up", collapse);
      return true;
    })();
    try {
      return await this.#sliding;
    } finally {
      this.#sliding = null;
    }
  }

  /* -------------------------------------------- */
  /*  Event Handlers                              */
  /* -------------------------------------------- */

  /**
   * The caret button.
   * @this {ClassicHotbar}
   */
  static #onToggleBar() {
    return this._collapsed ? this.expand() : this.collapse();
  }

  /**
   * The folder button opens the Macro Directory in its own window.
   * @this {ClassicHotbar}
   */
  static #onMacroDirectory() {
    return ui.macros.renderPopout();
  }
}

/* -------------------------------------------- */

export function init() {
  CONFIG.ui.hotbar = ClassicHotbar;
}
