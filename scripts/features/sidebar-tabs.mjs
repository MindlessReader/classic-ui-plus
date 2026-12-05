/**
 * Sidebar Tab Buttons
 *
 * Lets each user choose which buttons the right sidebar's tab bar shows. The tabs themselves are untouched: a hidden
 * tab still exists (ui.combat, ui.chat and so on keep working, and right-clicking is the only way to pop one out),
 * its button is just not shown. If the active tab's button is hidden, the first shown tab becomes active.
 *
 * The buttons are hidden with an inline `display: none` rather than the `hidden` attribute, which core sets itself
 * on every render for tabs that can't render (Sidebar#renderTabs). Inline, so it needs no stylesheet.
 *
 * Always on, with no world setting to turn it off: it hides nothing until a user chooses buttons to hide, and the menu
 * is each user's own.
 *
 * The Settings tab can't be hidden: the Esc menu has no other way to open the settings, so hiding it couldn't be
 * undone from the UI.
 */

import {MODULE_ID} from "../constants.mjs";

export const KEY = "sidebarTabs";
export const ALWAYS_ON = true;

/** The client setting: an array of hidden tab ids ("collapse" is the expand/collapse caret). */
const SETTING = "hiddenSidebarTabs";

/** Tabs that are always shown. */
const ALWAYS_SHOWN = new Set(["settings"]);

/** The id used for the expand/collapse caret, which is not a tab. */
const COLLAPSE = "collapse";

/* -------------------------------------------- */

export function init() {
  game.settings.register(MODULE_ID, SETTING, {
    scope: "client",
    config: false,
    type: new foundry.data.fields.ArrayField(new foundry.data.fields.StringField()),
    default: [],
    onChange: () => applyHiddenTabs(ui.sidebar)
  });
  game.settings.registerMenu(MODULE_ID, SETTING, {
    name: "CLASSIC_UI_PLUS.SidebarTabs.Menu.Name",
    label: "CLASSIC_UI_PLUS.SidebarTabs.Menu.Label",
    hint: "CLASSIC_UI_PLUS.SidebarTabs.Menu.Hint",
    icon: "fa-solid fa-table-columns",
    type: SidebarTabsConfig,
    restricted: false
  });
  Hooks.on("renderSidebar", applyHiddenTabs);
}

/* -------------------------------------------- */

/** @returns {Set<string>} The tab ids this user has hidden. */
function hiddenTabs() {
  const hidden = new Set(game.settings.get(MODULE_ID, SETTING));
  for ( const id of ALWAYS_SHOWN ) hidden.delete(id);
  return hidden;
}

/**
 * Show or hide the tab buttons, and move off the active tab if its button is now hidden.
 * @param {Sidebar} sidebar
 */
function applyHiddenTabs(sidebar) {
  const nav = sidebar?.element?.querySelector("nav.tabs");
  if ( !nav ) return;
  const hidden = hiddenTabs();
  const setShown = (button, shown) => {
    const li = button?.closest("li");
    if ( li ) li.style.display = shown ? "" : "none";
  };
  for ( const button of nav.querySelectorAll("[data-tab]") ) setShown(button, !hidden.has(button.dataset.tab));
  setShown(nav.querySelector('[data-action="toggleState"]'), !hidden.has(COLLAPSE));

  const active = sidebar.tabGroups.primary;
  if ( !hidden.has(active) ) return;
  const next = [...nav.querySelectorAll("[data-tab]")].find(b => {
    const li = b.closest("li");
    return !li.hidden && (li.style.display !== "none");
  });
  if ( next ) sidebar.changeTab(next.dataset.tab, "primary");
}

/* -------------------------------------------- */

/**
 * The settings window: a checkbox for each tab button this user can see.
 */
class SidebarTabsConfig extends foundry.applications.api.HandlebarsApplicationMixin(
  foundry.applications.api.ApplicationV2) {

  static DEFAULT_OPTIONS = {
    id: "classic-ui-plus-sidebar-tabs",
    tag: "form",
    window: {
      title: "CLASSIC_UI_PLUS.SidebarTabs.Menu.Name",
      icon: "fa-solid fa-table-columns",
      contentClasses: ["standard-form"]
    },
    position: {width: 360},
    form: {
      handler: SidebarTabsConfig.#onSubmit,
      closeOnSubmit: true
    }
  };

  static PARTS = {
    form: {template: `modules/${MODULE_ID}/templates/sidebar-tabs-config.hbs`},
    footer: {template: "templates/generic/form-footer.hbs"}
  };

  /** @override */
  async _prepareContext(_options) {
    const hidden = hiddenTabs();
    const tabs = [];
    for ( const [id, config] of Object.entries(ui.sidebar.constructor.TABS) ) {
      if ( ALWAYS_SHOWN.has(id) || (config.gmOnly && !game.user.isGM) ) continue;

      // As Sidebar#_prepareTabContext
      let {documentName, tooltip, icon} = config;
      if ( documentName ) {
        tooltip ??= getDocumentClass(documentName).metadata.labelPlural;
        icon ??= CONFIG[documentName]?.sidebarIcon;
      }
      tabs.push({id, icon, label: game.i18n.localize(tooltip ?? id), shown: !hidden.has(id)});
    }
    tabs.push({
      id: COLLAPSE,
      icon: "fa-solid fa-caret-right",
      label: game.i18n.localize("CLASSIC_UI_PLUS.SidebarTabs.Collapse"),
      shown: !hidden.has(COLLAPSE)
    });
    return {
      tabs,
      buttons: [{type: "submit", icon: "fa-solid fa-floppy-disk", label: "SETTINGS.Save"}]
    };
  }

  /**
   * Save the unchecked buttons as hidden.
   * @this {SidebarTabsConfig}
   */
  static async #onSubmit(_event, _form, formData) {
    const hidden = Object.entries(formData.object).filter(([, shown]) => !shown).map(([id]) => id);
    await game.settings.set(MODULE_ID, SETTING, hidden);
  }
}
