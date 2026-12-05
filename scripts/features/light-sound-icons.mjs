/**
 * Classic Light and Sound Icons
 *
 * Brings back the v13 control icon of ambient lights and sounds: a 60px dark rounded square at the light or sound's
 * origin with a bulb or speaker icon, crossed out while the light or sound is off and tinted red while it is hidden,
 * with an orange (red if hidden) border on hover. v14 instead draws only the outline of the light or sound's radius and
 * a small round handle at its origin, which is the only part that can be clicked.
 *
 * The icon is drawn as that origin ("translate") handle, so it is clicked and dragged exactly as the handle is: click
 * to select, drag to move (every selected light or sound moves with it), double-click to configure, right-click to turn
 * it on or off. v14's resize and rotate handles and its outline while hovered or selected are kept.
 *
 * Kept from v14 on purpose: a hidden (off) light or sound always shows its dashed outline, so you can see where it would
 * shine or be heard. v14 only shows it while hovered or selected.
 *
 * Ported from v13.351 `canvas/containers/elements/control-icon.mjs` and the `#drawControlIcon` / `refreshControl`
 * methods of `canvas/placeables/light.mjs` and `canvas/placeables/sound.mjs`.
 */

export const KEY = "lightSoundIcons";
export const PREVIEW = "light-sound-icons";

/** The classic icon drawn on a handle: {container, sprite, border, size}. */
const ICON = Symbol("classicIcon");

/**
 * The icons and on/hidden states of each document type, as in v13's refreshControl.
 * on: the icon while it emits light or is audible; off: otherwise. hidden: tinted red (v13 `this.id && ...`).
 */
const KINDS = {
  AmbientLight: {
    on: () => CONFIG.controlIcons.light,
    off: () => CONFIG.controlIcons.lightOff,
    isOn: object => !object._isLightSourceDisabled(),
    isHidden: document => document.hidden
  },
  AmbientSound: {
    on: () => CONFIG.controlIcons.sound,
    off: () => CONFIG.controlIcons.soundOff,
    isOn: object => object.isAudible,
    isHidden: document => document.hidden || !document.path
  }
};

/* -------------------------------------------- */

export function init() {
  const {ShapeControls, ShapeControlsHandle} = foundry.canvas.containers;
  const {AmbientLight, AmbientSound} = foundry.canvas.placeables;

  // The origin handle of a light or sound is drawn as the classic icon
  const drawHandle = ShapeControlsHandle.prototype.draw;
  ShapeControlsHandle.prototype.draw = async function(style) {
    const kind = classicKind(this);
    if ( !kind ) return drawHandle.call(this, style);
    return drawClassicIcon(this, kind);
  };

  // The handle turns with a cone's direction; keep the icon upright
  const refreshControls = ShapeControls.prototype._refresh;
  ShapeControls.prototype._refresh = function() {
    refreshControls.call(this);
    for ( const handle of this.handles.children ) {
      if ( handle[ICON] ) handle[ICON].container.rotation = -handle.rotation;
    }
  };

  // Keep the icon in step with the light or sound: on/off, hidden, hover. v14 refreshes the field, not the state,
  // when the darkness level changes, which can turn a light on or off.
  for ( const cls of [AmbientLight, AmbientSound] ) {
    for ( const method of ["_refreshState", "_refreshField"] ) {
      const original = cls.prototype[method];
      cls.prototype[method] = function(...args) {
        const result = original.apply(this, args);
        refreshIcon(this);
        return result;
      };
    }
  }
}

/* -------------------------------------------- */

/**
 * The kind of classic icon a handle should be drawn as, if any.
 * @param {ShapeControlsHandle} handle
 * @returns {object|undefined}
 */
function classicKind(handle) {
  if ( handle.name !== "translate" ) return;
  return KINDS[handle.controls?.document?.documentName];
}

/* -------------------------------------------- */

/**
 * Draw the v13 ControlIcon on a handle: a 60px dark rounded square, the icon, and a border shown on hover.
 * @param {ShapeControlsHandle} handle
 * @param {object} kind
 */
async function drawClassicIcon(handle, kind) {
  handle.clear();
  handle.removeChildren().forEach(c => c.destroy({children: true}));
  delete handle[ICON];
  const {loadTexture} = foundry.canvas;
  await Promise.all([loadTexture(kind.on()), loadTexture(kind.off())]);
  if ( handle.destroyed ) return;

  // As v13 ControlIcon, centered on the origin instead of placed by its top left corner
  const s = canvas.dimensions.uiScale;
  const size = 60 * s;
  const [x, y, w, h] = [-(size / 2) - (2 * s), -(size / 2) - (2 * s), size + (4 * s), size + (4 * s)];
  const container = handle.addChild(new PIXI.Container());
  container.eventMode = "none";
  const bg = container.addChild(new PIXI.Graphics());
  bg.beginFill(0x000000, 0.4).lineStyle(2 * s, 0x000000, 1.0).drawRoundedRect(x, y, w, h, 5 * s).endFill();
  const sprite = container.addChild(new PIXI.Sprite());
  sprite.anchor.set(0.5, 0.5);
  const border = container.addChild(new PIXI.Graphics());
  border.lineStyle(2 * s, 0xFFFFFF, 1.0).drawRoundedRect(x, y, w, h, 5 * s);
  border.visible = false;
  handle[ICON] = {container, sprite, border, size};

  // The whole square is the handle's hit area. It is upright while the handle may be turned (cones).
  handle.hitArea = {
    contains: (px, py) => {
      const r = handle.rotation;
      const cos = Math.cos(r);
      const sin = Math.sin(r);
      const ix = (px * cos) - (py * sin);
      const iy = (px * sin) + (py * cos);
      return (ix >= x) && (ix <= x + w) && (iy >= y) && (iy <= y + h);
    }
  };
  container.rotation = -handle.rotation;
  handle.cursor = "pointer";

  const object = handle.controls.document?.object;
  if ( object?.controls === handle.controls ) refreshIcon(object);
}

/* -------------------------------------------- */

/**
 * Show a light or sound's state on its icon (v13 refreshControl), and its dashed outline while hidden.
 * @param {AmbientLight|AmbientSound} object
 */
function refreshIcon(object) {
  const kind = KINDS[object.document?.documentName];
  const handle = object.controls?.handles?.children.find(h => h[ICON]);
  if ( !kind || !handle ) return;
  const {sprite, border, size} = handle[ICON];
  const document = object.document;
  const hidden = !!object.id && kind.isHidden(document);
  sprite.texture = foundry.canvas.getTexture(kind.isOn(object) ? kind.on() : kind.off()) ?? PIXI.Texture.EMPTY;
  sprite.width = sprite.height = size;
  sprite.tint = hidden ? 0xFF3300 : 0xFFFFFF;
  border.tint = hidden ? 0xFF3300 : 0xFF5500;
  border.visible = object.hover || object.layer.highlightObjects;

  // Where a hidden light or sound would be, always (v14 shows it only while hovered or selected)
  if ( document.hidden ) object.controls.border.visible = true;

  // The elevation tooltip sits above the icon, as in v13, instead of over it
  const tooltip = object.tooltip;
  if ( tooltip ) tooltip.pivot.y = ((size / 2) + (12 * canvas.dimensions.uiScale)) / (tooltip.scale.y || 1);
}
