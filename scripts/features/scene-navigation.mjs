/**
 * Classic Scene Navigation (formerly the standalone classic-scene-navigation module)
 *
 * Replaces the v13+ Scene Navigation (a vertical list in the left column, split into viewed / active / inactive
 * groups, whose caret only reveals the inactive group) with the v12 one: a horizontal row of scene tabs across the
 * top of the screen in navigation order, whose caret button slides the whole row up and down.
 *
 * Ported from v12.323 `client/apps/hud/navigation.js`, `templates/hud/navigation.html` and the `#navigation` rules
 * of `public/css/style.css`, onto v14's ApplicationV2 SceneNavigation. `ui.nav` keeps v14's public API (expand,
 * collapse, toggleExpanded, expanded) and the getSceneContextOptions / collapseSceneNavigation hooks still fire.
 *
 * v12 differences that are kept on purpose:
 * - Scene Levels are new in v14, and the navigation is core's only control for switching between them, so the
 *   viewed Scene's levels are shown as a second row of tabs when it has more than one.
 * - Drag and drop, the context menu and the update filter use v14's APIs; their behavior is v12's.
 */

import {MODULE_ID} from "../constants.mjs";

export const KEY = "sceneNavigation";
export const PREVIEW = "scene-navigation";
export const STANDALONE = "classic-scene-navigation";

/** v12 SceneNavigation#render: only these Scene changes re-render the bar. */
const RENDER_EVENTS = ["createScene", "updateScene", "deleteScene"];
const UPDATE_KEYS = ["name", "ownership", "active", "navigation", "navName", "navOrder"];

/** Space left between the bar and the sidebar, in unscaled pixels. */
const SIDEBAR_GAP = 16;

/** Space left between the bar and what other modules prepend to #ui-top, in unscaled pixels. */
const TOP_GAP = 8;

/** jQuery's default "swing" easing, used by v12's slideUp/slideDown. */
const SWING = "cubic-bezier(0.37, 0, 0.63, 1)";

class ClassicSceneNavigation extends foundry.applications.ui.SceneNavigation {

  /** @override */
  static DEFAULT_OPTIONS = {
    id: "navigation",
    actions: {
      viewScene: ClassicSceneNavigation.#onClickScene,
      viewLevel: ClassicSceneNavigation.#onClickLevel,
      toggleNav: ClassicSceneNavigation.#onToggleNav
    }
  };

  /** @override */
  static PARTS = {
    navigation: {
      root: true,
      template: `modules/${MODULE_ID}/templates/scene-navigation.hbs`
    }
  };

  /**
   * Navigation collapsed state (same name as v12).
   * @type {boolean}
   */
  _collapsed = false;

  /** The running slide animation, if any. */
  #sliding = null;

  /** Keeps the bar fitted between the scene controls and the sidebar, and below what other modules prepend to #ui-top. */
  #resizeObserver = null;

  /* -------------------------------------------- */

  /**
   * Drop v14's "faded-ui" and "flexcol" classes, which DEFAULT_OPTIONS would otherwise inherit.
   * @override
   */
  _initializeApplicationOptions(options) {
    const applicationOptions = super._initializeApplicationOptions(options);
    applicationOptions.classes = applicationOptions.classes.filter(c => !["faded-ui", "flexcol"].includes(c));
    return applicationOptions;
  }

  /* -------------------------------------------- */
  /*  Properties                                  */
  /* -------------------------------------------- */

  /**
   * The Scenes shown in the bar, in navigation order (v12 SceneNavigation#scenes).
   * @type {Scene[]}
   */
  get scenes() {
    const scenes = game.scenes.filter(s => (s.navigation && s.visible) || s.active || s.isView);
    scenes.sort((a, b) => a.navOrder - b.navOrder);
    return scenes;
  }

  /** @override */
  get expanded() {
    return !this._collapsed;
  }

  /* -------------------------------------------- */
  /*  Rendering                                   */
  /* -------------------------------------------- */

  /** @override */
  _canRender(options) {
    const {renderContext, renderData} = options;
    if ( !renderContext ) return;
    if ( !RENDER_EVENTS.includes(renderContext) ) return false;
    if ( renderContext !== "updateScene" ) return;
    const changes = Array.isArray(renderData) ? renderData : [renderData];
    if ( !changes.some(d => d && UPDATE_KEYS.some(k => k in d)) ) return false;
  }

  /* -------------------------------------------- */

  /** @override */
  async _prepareContext(_options) {
    const TextEditor = foundry.applications.ux.TextEditor.implementation;
    const scenes = this.scenes.map(scene => ({
      id: scene.id,
      active: scene.active,
      name: TextEditor.truncateText(scene.navName || scene.name, {maxLength: 32}),
      tooltip: (scene.navName && game.user.isGM) ? scene.name : null,
      users: this.#userPips(u => u.viewedScene === scene.id),
      css: [
        scene.isView ? "view" : null,
        scene.active ? "active" : null,
        scene.ownership.default === 0 ? "gm" : null
      ].filterJoin(" ")
    }));
    return {collapsed: this._collapsed, scenes, levels: this.#prepareLevels()};
  }

  /* -------------------------------------------- */

  /**
   * The viewed Scene's levels, topmost first as in v14, or null if it has fewer than two.
   * @returns {object[]|null}
   */
  #prepareLevels() {
    const scene = game.scenes.viewed;
    if ( !scene ) return null;
    const levels = Array.from(scene.availableLevels ?? []);
    if ( levels.length < 2 ) return null;
    const TextEditor = foundry.applications.ux.TextEditor.implementation;
    return levels.toReversed().map(level => ({
      id: level.id,
      sceneId: scene.id,
      name: TextEditor.truncateText(level.name, {maxLength: 32}),
      css: level.isView ? "view" : "",
      users: this.#userPips(u => (u.viewedScene === scene.id) && (u.viewedLevel === level.id))
    }));
  }

  /* -------------------------------------------- */

  /**
   * The v12 player pips: the first letter of each active user's name on their user color.
   * @param {(user: User) => boolean} filter
   * @returns {{letter: string, color: string}[]}
   */
  #userPips(filter) {
    return game.users.reduce((arr, u) => {
      if ( u.active && filter(u) ) arr.push({letter: u.name[0], color: u.color.css});
      return arr;
    }, []);
  }

  /* -------------------------------------------- */

  /**
   * Put the bar where v14's navigation goes: the template slot in #ui-left-column-2, beside the scene controls.
   * @override
   */
  async _insertElement(element, _options) {
    const existing = document.getElementById(element.id) ?? document.getElementById("scene-navigation");
    if ( existing ) existing.replaceWith(element);
    else (document.getElementById("ui-left-column-2") ?? document.body).prepend(element);
  }

  /* -------------------------------------------- */

  /**
   * v14's SceneNavigation#_onFirstRender, with the context menu on level tabs as well as scene tabs.
   * @override
   */
  async _onFirstRender(_context, _options) {
    game.scenes.apps.push(this);
    if ( game.user.isGM ) {
      this._createContextMenu(this._getContextMenuOptions, ".scene, .level", {
        fixed: true,
        hookName: "getSceneContextOptions",
        parentClassHooks: false
      });
    }
    const nav = this.element;
    nav.classList.toggle("collapsed", this._collapsed);
    nav.setAttribute("aria-label", game.i18n.localize("CLASSIC_UI_PLUS.SceneNav.NavLabel"));
    nav.dataset.tooltipDirection = "CENTER";

    // Stretch the bar to the sidebar's left edge, like v12's #ui-top. #ui-right resizes whenever the sidebar is
    // rendered, expanded or collapsed; the body's style changes when the UI scale changes; #ui-top's contents change
    // when another module adds, re-renders or removes something there.
    const fit = () => this.#fit();
    this.#resizeObserver = new ResizeObserver(fit);
    const right = document.getElementById("ui-right");
    if ( right ) this.#resizeObserver.observe(right);
    new MutationObserver(fit).observe(document.body, {attributes: true, attributeFilter: ["style"]});
    const top = document.getElementById("ui-top");
    if ( top ) new MutationObserver(fit).observe(top, {childList: true, subtree: true, attributes: true});
    window.addEventListener("resize", fit);
  }

  /* -------------------------------------------- */

  /**
   * v14's SceneNavigation#_onRender sets up its own layout and drop zones, so it is not called.
   * @override
   */
  async _onRender(_context, _options) {
    this.#fit();

    // v12 Application#_canDragStart and #_canDragDrop: GM only
    if ( !game.user.isGM ) return;
    new foundry.applications.ux.DragDrop.implementation({
      dragSelector: ".scene",
      callbacks: {
        dragstart: this.#onDragStart.bind(this),
        drop: this.#onDrop.bind(this)
      }
    }).bind(this.element);
  }

  /* -------------------------------------------- */

  /**
   * Set the bar's width so it spans from the scene controls to the sidebar, and move it down below anything other
   * modules prepended to #ui-top. In v12 the bar was in #ui-top, so what they prepended there (Party Resources'
   * status bar, for one) sat above it; here the bar is in the left column and would cover it instead. The scene
   * controls move down with it so the two still line up (see the stylesheet).
   */
  #fit() {
    const nav = this.element;
    if ( !nav?.isConnected ) return;
    const scale = Number(getComputedStyle(document.body).getPropertyValue("--ui-scale")) || 1;
    const sidebar = document.getElementById("sidebar");
    const edge = (sidebar && (sidebar.tagName !== "TEMPLATE")) ? sidebar.getBoundingClientRect().left
      : window.innerWidth;
    const width = ((edge - nav.getBoundingClientRect().left) / scale) - SIDEBAR_GAP;
    nav.style.width = `${Math.max(Math.floor(width), 200)}px`;

    // The scene controls are padded so their buttons' outlines aren't clipped; take that off so the buttons
    // themselves line up with the tabs.
    const left = document.getElementById("ui-left");
    if ( !left ) return;
    const offset = this.#prependedHeight(scale);
    const controls = document.getElementById("scene-controls");
    const padding = controls ? parseFloat(getComputedStyle(controls).paddingTop) || 0 : 0;
    left.style.setProperty("--classic-scene-nav-offset", `${offset}px`);
    left.style.setProperty("--classic-scene-nav-controls-offset", `${offset - padding}px`);
  }

  /* -------------------------------------------- */

  /**
   * How far down the elements prepended to #ui-top reach, plus TOP_GAP, measured from the top of the bar's column.
   * Core's only element there is #loading, so whatever comes before it was prepended.
   * @param {number} scale    The UI scale
   * @returns {number}        Unscaled pixels
   */
  #prependedHeight(scale) {
    const column = this.element.parentElement;
    const loading = document.getElementById("loading");
    if ( !column || (loading?.parentElement?.id !== "ui-top") ) return 0;
    let bottom = -Infinity;
    for ( let el = loading.previousElementSibling; el; el = el.previousElementSibling ) {
      const rect = el.getBoundingClientRect();
      if ( rect.height ) bottom = Math.max(bottom, rect.bottom + parseFloat(getComputedStyle(el).marginBottom) * scale);
    }
    if ( bottom === -Infinity ) return 0;
    const offset = ((bottom - column.getBoundingClientRect().top) / scale) + TOP_GAP;
    return Math.max(Math.ceil(offset), 0);
  }

  /* -------------------------------------------- */
  /*  Context Menu                                */
  /* -------------------------------------------- */

  /**
   * v12's scene context menu (Activate, Configure, Scene Notes, Preload Scene, Toggle Navigation) plus the entries v14
   * added (View, Pull Everyone). As in v14, level tabs get View, Pull Everyone, Configure and Preload for that level.
   * Other modules can still add entries through the getSceneContextOptions hook.
   * @override
   */
  _getContextMenuOptions() {
    const getScene = li => game.scenes.get(li.dataset.sceneId);
    return [
      {
        label: "SCENE.View",
        icon: "fas fa-eye",
        visible: li => {
          if ( !li.dataset.sceneId ) return false;
          if ( li.dataset.sceneId !== canvas.scene?.id ) return true;
          return !!li.dataset.levelId && (li.dataset.levelId !== canvas.level?.id);
        },
        onClick: (_event, li) => getScene(li)?.view({level: li.dataset.levelId})
      },
      {
        label: "SCENE.Activate",
        icon: "fas fa-bullseye",
        visible: li => game.user.isGM && !li.dataset.levelId && (getScene(li)?.active === false),
        onClick: (_event, li) => getScene(li)?.activate()
      },
      {
        label: "SCENE.PullEveryone",
        icon: "fas fa-diamond-turn-right",
        visible: li => {
          if ( !li.dataset.sceneId || !game.user.isGM ) return false;
          return game.users.some(u => u.active && ((u.viewedScene !== li.dataset.sceneId)
            || (!!li.dataset.levelId && (u.viewedLevel !== li.dataset.levelId))));
        },
        onClick: (_event, li) => getScene(li)?.pullUsers(game.users, {level: li.dataset.levelId})
      },
      {
        label: "CLASSIC_UI_PLUS.SceneNav.Configure",
        icon: "fas fa-cogs",
        visible: () => game.user.isGM,
        onClick: (_event, li) => {
          const scene = getScene(li);
          const doc = li.dataset.levelId ? scene?.levels.get(li.dataset.levelId) : scene;
          doc?.sheet.render(true);
        }
      },
      {
        label: "SCENE.Notes",
        icon: "fas fa-scroll",
        visible: li => game.user.isGM && !li.dataset.levelId && !!getScene(li)?.journal,
        onClick: (_event, li) => {
          const scene = getScene(li);
          const entry = scene?.journal;
          if ( !entry ) return;
          const options = {};
          if ( scene.journalEntryPage ) options.pageId = scene.journalEntryPage;
          entry.sheet.render(true, options);
        }
      },
      {
        label: "CLASSIC_UI_PLUS.SceneNav.Preload",
        icon: "fas fa-download",
        visible: () => game.user.isGM,
        onClick: (_event, li) => {
          game.scenes.preload(li.dataset.sceneId, {level: li.dataset.levelId, broadcast: true});
        }
      },
      {
        label: "SCENE.ToggleNav",
        icon: "fas fa-compass",
        visible: li => game.user.isGM && !li.dataset.levelId && (getScene(li)?.active === false),
        onClick: (_event, li) => {
          const scene = getScene(li);
          scene?.update({navigation: !scene.navigation});
        }
      }
    ];
  }

  /* -------------------------------------------- */
  /*  Expand and Collapse                         */
  /* -------------------------------------------- */

  /**
   * Expand the navigation, sliding the scene list down if it is collapsed.
   * @override
   */
  expand() {
    if ( !this._collapsed ) return true;
    return this.#slide(false);
  }

  /**
   * Collapse the navigation, sliding the scene list up if it is expanded.
   * @override
   */
  async collapse() {
    if ( this._collapsed ) return true;
    return this.#slide(true);
  }

  /** @override */
  toggleExpanded(expanded) {
    expanded ??= this._collapsed;
    return expanded ? this.expand() : this.collapse();
  }

  /* -------------------------------------------- */

  /**
   * v12's 200ms jQuery slideUp/slideDown of #scene-list, then the collapsed class and caret swap.
   * @param {boolean} collapse
   * @returns {Promise<boolean>}
   */
  async #slide(collapse) {
    if ( this.#sliding ) return this.#sliding;
    this.#sliding = (async () => {
      const list = this.element?.querySelector("#scene-list");
      if ( list ) {
        if ( !collapse ) list.style.display = "block";  // Shown during the slide, before .collapsed is removed
        const height = list.scrollHeight;
        list.style.overflow = "hidden";
        const frames = [{height: `${height}px`}, {height: "0px"}];
        if ( !collapse ) frames.reverse();
        try {
          await list.animate(frames, {duration: 200, easing: SWING}).finished;
        } catch {}  // Cancelled by a re-render
        list.style.overflow = "";
        list.style.display = "";
      }
      this._collapsed = collapse;
      const nav = this.element;
      nav?.classList.toggle("collapsed", collapse);
      const icon = nav?.querySelector("#nav-toggle i");
      icon?.classList.toggle("fa-caret-up", !collapse);
      icon?.classList.toggle("fa-caret-down", collapse);
      Hooks.callAll("collapseSceneNavigation", this, this._collapsed);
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
   * Left-click a scene to view it.
   * @this {ClassicSceneNavigation}
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static #onClickScene(event, target) {
    event.preventDefault();
    game.scenes.get(target.dataset.sceneId)?.view();
  }

  /**
   * Left-click a level to view it.
   * @this {ClassicSceneNavigation}
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static #onClickLevel(event, target) {
    event.preventDefault();
    game.scenes.get(target.dataset.sceneId)?.view({level: target.dataset.levelId});
  }

  /**
   * The caret button.
   * @this {ClassicSceneNavigation}
   * @param {PointerEvent} event
   */
  static #onToggleNav(event) {
    event.preventDefault();
    return this._collapsed ? this.expand() : this.collapse();
  }

  /* -------------------------------------------- */

  /**
   * Start dragging a scene. The drag data lets it be dropped elsewhere too, as in v12.
   * @param {DragEvent} event
   */
  #onDragStart(event) {
    const li = event.currentTarget.closest(".scene");
    const scene = game.scenes.get(li?.dataset.sceneId);
    if ( !scene ) return;
    event.dataTransfer.setData("text/plain", JSON.stringify(scene.toDragData()));
  }

  /**
   * Drop a scene on the bar to move it in navigation order, before the scene it is dropped on, or last if it is
   * dropped on empty space. Siblings are only the scenes shown in the bar, as in v12.
   * @param {DragEvent} event
   */
  async #onDrop(event) {
    const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event);
    if ( data.type !== "Scene" ) return;
    const scene = await CONFIG.Scene.documentClass.fromDropData(data);
    if ( !scene || scene.pack ) return;
    const dropTarget = event.target.closest(".scene") || null;
    const sibling = dropTarget ? game.scenes.get(dropTarget.dataset.sceneId) : null;
    if ( sibling && (sibling.id === scene.id) ) return;
    const siblings = this.scenes.filter(s => s.id !== scene.id);
    return scene.sortRelative({target: sibling, siblings, sortKey: "navOrder"});
  }
}

/* -------------------------------------------- */

export function init() {
  CONFIG.ui.nav = ClassicSceneNavigation;
}

export function ready() {
  if ( game.user.isGM && game.modules.get("monks-scene-navigation")?.active ) {
    ui.notifications.warn("CLASSIC_UI_PLUS.SceneNav.MonksConflict", {localize: true});
  }
}
