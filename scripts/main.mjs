/**
 * Classic UI Plus
 *
 * More pre-v14 interface for Foundry VTT v14, meant to be used alongside mxzf's Classic UI. Each feature is its own
 * script in scripts/features/ and has a world setting to turn it off (applied on reload), unless it is ALWAYS_ON.
 *
 * A feature script exports:
 * - KEY          The feature's setting key, also used for its CLASSIC_UI_PLUS.Feature.<KEY> localization.
 * - ALWAYS_ON    (optional) true for a feature with no on/off setting, because it changes nothing until a user asks
 *                (e.g. a menu of their own choices). Such a feature needs no CLASSIC_UI_PLUS.Feature.<KEY> localization.
 * - PREVIEW      (optional) The name of a before/after screenshot in assets/previews/ (without .png), shown under the
 *                feature's setting in Configure Settings. Click it to see it full size.
 * - STANDALONE   (optional) The id of the standalone module the feature came from. While that module is active the
 *                feature stays off, so the two don't patch the same things twice.
 * - init()       Called in the init hook when the feature is on. Register settings and hooks here.
 * - ready()      (optional) Called in the ready hook when the feature is on.
 *
 * To add a feature, add its script to FEATURES, its Name/Hint to lang/en.json, and any stylesheet as an @import in
 * styles/classic-ui-plus.css (not module.json, which the server only reads when the world launches).
 */

import {MODULE_ID} from "./constants.mjs";
import * as sceneNavigation from "./features/scene-navigation.mjs";
import * as measurementTools from "./features/measurement-tools.mjs";
import * as macroBar from "./features/macro-bar.mjs";
import * as sidebarExpanded from "./features/sidebar-expanded.mjs";
import * as sidebarTabs from "./features/sidebar-tabs.mjs";
import * as pause from "./features/pause.mjs";
import * as lightSoundIcons from "./features/light-sound-icons.mjs";
import * as classicRuler from "./features/classic-ruler.mjs";

const FEATURES = [sceneNavigation, measurementTools, classicRuler, lightSoundIcons, macroBar, sidebarExpanded,
  sidebarTabs, pause];

/** Features that are on and running. */
const running = [];

/** Features that are on but held off by their active standalone module. */
const blocked = [];

Hooks.once("init", () => {
  for ( const feature of FEATURES ) {
    if ( feature.ALWAYS_ON ) continue;
    game.settings.register(MODULE_ID, feature.KEY, {
      name: `CLASSIC_UI_PLUS.Feature.${feature.KEY}.Name`,
      hint: `CLASSIC_UI_PLUS.Feature.${feature.KEY}.Hint`,
      scope: "world",
      config: true,
      type: Boolean,
      default: true,
      requiresReload: true
    });
  }

  // Previews are shown whether or not the feature is on
  Hooks.on("renderSettingsConfig", addPreviews);

  for ( const feature of FEATURES ) {
    if ( !feature.ALWAYS_ON && !game.settings.get(MODULE_ID, feature.KEY) ) continue;
    if ( feature.STANDALONE && game.modules.get(feature.STANDALONE)?.active ) {
      blocked.push(feature);
      continue;
    }
    feature.init();
    running.push(feature);
  }
});

Hooks.once("ready", () => {
  if ( game.user.isGM ) {
    for ( const feature of blocked ) {
      ui.notifications.warn(game.i18n.format("CLASSIC_UI_PLUS.StandaloneActive", {
        feature: game.i18n.localize(`CLASSIC_UI_PLUS.Feature.${feature.KEY}.Name`),
        module: game.modules.get(feature.STANDALONE).title
      }));
    }
  }
  for ( const feature of running ) feature.ready?.();
});

/* -------------------------------------------- */

/**
 * Show each feature's preview screenshot under its setting. The settings window renders every category at once and
 * re-renders after loading, so a setting that already has its preview is skipped.
 * @param {foundry.applications.settings.SettingsConfig} _app
 * @param {HTMLElement} element
 */
function addPreviews(_app, element) {
  for ( const feature of FEATURES ) {
    if ( !feature.PREVIEW ) continue;
    const group = element.querySelector(`[name="${MODULE_ID}.${feature.KEY}"]`)?.closest(".form-group");
    if ( !group || group.querySelector(".classic-ui-plus-preview") ) continue;
    const name = game.i18n.localize(`CLASSIC_UI_PLUS.Feature.${feature.KEY}.Name`);
    const src = `modules/${MODULE_ID}/assets/previews/${feature.PREVIEW}.png`;
    const img = document.createElement("img");
    img.className = "classic-ui-plus-preview";
    img.src = src;
    img.alt = game.i18n.format("CLASSIC_UI_PLUS.Preview.Alt", {feature: name});
    img.loading = "lazy";
    img.tabIndex = 0;
    img.dataset.tooltip = "CLASSIC_UI_PLUS.Preview.Enlarge";
    const open = async () => {
      const popout = new foundry.applications.apps.ImagePopout({src, window: {title: name}});
      await popout.render({force: true});
      // The popout's height is the image's at that width, without the header and padding: fit it to its content
      popout.setPosition({height: "auto"});
    };
    img.addEventListener("click", open);
    img.addEventListener("keydown", event => {
      if ( (event.key === "Enter") || (event.key === " ") ) {
        event.preventDefault();
        open();
      }
    });
    group.append(img);
  }
}
