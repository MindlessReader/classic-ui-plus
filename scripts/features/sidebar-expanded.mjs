/**
 * Expanded Sidebar
 *
 * v14 starts the right sidebar collapsed to its tab buttons. Before v13 it always started expanded, showing the
 * active tab (Chat), so it is expanded once when it is first rendered. Collapsing it afterwards works as usual.
 *
 * The render hook fires after Sidebar#_onFirstRender, which renders the tabs (including Chat, whose notifications
 * Sidebar#toggleExpanded updates).
 */

export const KEY = "sidebarExpanded";

export function init() {
  Hooks.once("renderSidebar", sidebar => {
    if ( !sidebar.expanded ) sidebar.expand();
  });
}
