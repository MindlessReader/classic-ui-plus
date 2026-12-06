/**
 * Classic Ruler
 *
 * Makes the Ruler tool behave like the v12 ruler again:
 *
 * - Its start, waypoints and end snap to the centers of grid spaces. Since v13, BaseRuler.getSnappedPoint snaps to the
 *   nearest center, vertex or edge midpoint (and corner on square grids), so on a square grid most clicks land on a
 *   corner or an edge: only the middle quarter of a square snaps to its center.
 * - The grid spaces it passes through are highlighted in its user's color. Since v13 only the TokenRuler of a dragged
 *   token highlights the grid; the Ruler tool draws just the line.
 *
 * Ported from v12.323 `client/pixi/layers/controls/ruler.js`: `_getMeasurementOrigin` and `_getMeasurementDestination`
 * snapped with `canvas.grid.getCenterPoint`, and `measure` cleared the `Ruler.<userId>` highlight layer and called
 * `_highlightMeasurementSegment` on every segment, which highlights `canvas.grid.getDirectPath([A, B])` with
 * `highlightPosition` at its default alpha of 0.25. v12 skipped teleport segments, which only a token move had.
 *
 * In v14.368 every snap of the Ruler (drag start, mouse move, Ctrl+click waypoint) goes through
 * `this.constructor.getSnappedPoint`, so overriding that static method covers all of them. Shift still measures without
 * snapping, as in v12 and v14. The highlight is redrawn in `_refresh`, which runs whenever the path or hidden state
 * changes, for this user's ruler and for the rulers other users broadcast. A hidden ruler is only highlighted for its
 * own user, as only they see its line.
 *
 * The subclass extends whatever CONFIG.Canvas.rulerClass is at setup, so a system's ruler is kept. pf2e's RulerPF2e
 * moves every later point to the same position within its square as the start; with the start on a center, that is
 * the center of the square the point snapped to. Token drags use CONFIG.Token.rulerClass and are not changed.
 */

export const KEY = "classicRuler";
export const PREVIEW = "classic-ruler";

export function init() {
  // Set in setup, after the system has assigned its own ruler class in init. Rulers are created when the canvas draws.
  Hooks.once("setup", () => {
    CONFIG.Canvas.rulerClass = createClassicRuler(CONFIG.Canvas.rulerClass);
  });
}

/* -------------------------------------------- */

/**
 * @param {typeof foundry.canvas.interaction.Ruler} Base    The configured ruler class
 * @returns {typeof foundry.canvas.interaction.Ruler}
 */
function createClassicRuler(Base) {
  return class ClassicRuler extends Base {

    /** @override */
    static getSnappedPoint({x, y}) {
      return canvas.grid.getSnappedPoint({x, y}, {mode: CONST.GRID_SNAPPING_MODES.CENTER, resolution: 1});
    }

    /* -------------------------------------------- */

    /**
     * The name of this ruler's grid highlight layer, as in v12.
     * @type {string}
     */
    get highlightName() {
      return `Ruler.${this.user.id}`;
    }

    /* -------------------------------------------- */

    /** @inheritDoc */
    _refresh() {
      super._refresh();
      this.#highlightPath();
    }

    /* -------------------------------------------- */

    /** @inheritDoc */
    destroy() {
      super.destroy();
      canvas.interface.grid?.destroyHighlightLayer(this.highlightName);
    }

    /* -------------------------------------------- */

    /**
     * Highlight the grid spaces of a shortest direct path through each segment, as v12's ruler did.
     */
    #highlightPath() {
      const grid = canvas.interface.grid;
      if ( !grid?.highlight ) return;
      const name = this.highlightName;
      if ( !this.visible || canvas.grid.isGridless ) {
        grid.clearHighlightLayer(name);
        return;
      }
      grid.addHighlightLayer(name).clear();
      const color = this.user.color;
      const path = this.path;
      for ( let i = 1; i < path.length; i++ ) {
        const {x: x0, y: y0} = path[i - 1];
        const {x: x1, y: y1} = path[i];
        for ( const offset of canvas.grid.getDirectPath([{x: x0, y: y0}, {x: x1, y: y1}]) ) {
          const {x, y} = canvas.grid.getTopLeftPoint(offset);
          grid.highlightPosition(name, {x, y, color});
        }
      }
    }
  };
}
