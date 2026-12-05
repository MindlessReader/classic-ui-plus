/**
 * Classic UI Plus
 *
 * More pre-v14 interface for Foundry VTT v14, meant to be used alongside mxzf's Classic UI. Each feature is its own
 * script in scripts/features/ and has a world setting to turn it off (applied on reload).
 *
 * A feature script exports:
 * - KEY          The feature's setting key, also used for its CLASSIC_UI_PLUS.Feature.<KEY> localization.
 * - STANDALONE   (optional) The id of the standalone module the feature came from. While that module is active the
 *                feature stays off, so the two don't patch the same things twice.
 * - init()       Called in the init hook when the feature is on. Register settings and hooks here.
 * - ready()      (optional) Called in the ready hook when the feature is on.
 *
 * To add a feature, add its script to FEATURES and its Name/Hint to lang/en.json.
 */

import {MODULE_ID} from "./constants.mjs";
import * as sceneNavigation from "./features/scene-navigation.mjs";
import * as measurementTools from "./features/measurement-tools.mjs";
import * as macroBar from "./features/macro-bar.mjs";
import * as sidebarExpanded from "./features/sidebar-expanded.mjs";
import * as sidebarTabs from "./features/sidebar-tabs.mjs";

const FEATURES = [sceneNavigation, measurementTools, macroBar, sidebarExpanded, sidebarTabs];

/** Features that are on and running. */
const running = [];

/** Features that are on but held off by their active standalone module. */
const blocked = [];

Hooks.once("init", () => {
  for ( const feature of FEATURES ) {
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

  for ( const feature of FEATURES ) {
    if ( !game.settings.get(MODULE_ID, feature.KEY) ) continue;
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
