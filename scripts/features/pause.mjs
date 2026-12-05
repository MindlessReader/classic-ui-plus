/**
 * Classic Pause
 *
 * Gives the v14 "Game Paused" banner the v12 look: a 100px strip near the bottom of the screen with a small dark
 * smudge behind the words, the clockwork icon at half opacity spinning behind the text, and "Game Paused" in the UI
 * font. v14's banner is a 180px full-width band across the middle of the screen with an opaque icon above uppercase
 * serif text, and the whole banner pulses.
 *
 * Ported from v12.323 `templates/hud/pause.html` and the `#pause` rules of `public/css/style.css`. v14's GamePause
 * builds the same <figure><img><figcaption> markup, so only the icon and the styles change.
 *
 * xdy-pf2e-workbench's custom pause image, text and no-spin options keep working: it sets the image through a CSS
 * variable and edits the text and spin class in the DOM, and its position variables default to v12's values.
 */

export const KEY = "classicPause";
export const PREVIEW = "pause-banner";

class ClassicGamePause extends foundry.applications.ui.GamePause {

  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ["classic-pause"]
  };

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.icon = "icons/svg/clockwork.svg";
    return context;
  }
}

export function init() {
  CONFIG.ui.pause = ClassicGamePause;
}
