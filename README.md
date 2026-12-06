# Classic UI Plus

More pre-v14 interface for Foundry VTT v14. It's meant to be used alongside [Classic UI](https://gitlab.com/mxzf/classic-ui) and adds features that Classic UI doesn't cover. You can turn each feature off in the module settings.

## Install

```
https://github.com/MindlessReader/classic-ui-plus/releases/latest/download/module.json
```

## Features

Each screenshot shows v14 with Classic UI on the left (or top) and the same screen with that one feature of Classic UI Plus turned on.

### Classic Scene Navigation

![The v14 scene list next to the v12-style scene navigation bar](assets/previews/scene-navigation.png)

Brings back the v12 scene navigation bar: a horizontal row of scene tabs across the top of the screen, in navigation order, with the caret button that slides the whole bar up and down.

- Scenes stay in their navigation order. The active and viewed scenes aren't moved to the front.
- The active scene has a bullseye icon. The scene you're viewing is outlined in orange. GM-only scenes are purple.
- Each tab shows player pips (the first letter of each player's name, on their color) for the players viewing that scene.
- Right-click menu (GM): v12's Activate, Configure, Scene Notes, Preload Scene and Toggle Navigation, plus v14's View and Pull Everyone.
- GMs can drag tabs to reorder them.

If the scene you're viewing has more than one Level (new in v14), its levels appear as a second row of tabs below the scenes. Click one to switch to it, or right-click it to view, pull everyone to, configure or preload that level.

Monk's Scene Navigation also replaces the navigation bar, so don't run both.

### Classic Measurement Controls

![v14's scene controls next to the Measurement Controls menu, with a circle template drawn](assets/previews/measurement-controls.png)

Brings back the pre-v14 Measurement Controls menu (circle, cone, rectangle, ray). The templates it draws are Regions in core template mode, so they highlight the grid spaces they cover like the old Measured Templates did.

- Drag sizing and snapping, rotation with Ctrl/Shift + mouse wheel, and the template control icon work as in v13 (including pf2e's v13 rules on square grids).
- Hold Alt while drawing, or right-click a template's icon, to hide it from other players.
- The cone angle is a setting: 90 degrees for pf2e by default, 53.13 otherwise.

### Classic Ruler

![The v14 ruler snapped to grid corners next to the classic ruler measuring center to center with the grid spaces highlighted](assets/previews/classic-ruler.png)

Makes the Ruler tool work like the v12 ruler again:

- Its start, waypoints and end snap to the centers of grid spaces. Since v13 it snaps to whichever corner, edge midpoint or center is nearest, so on a square grid most clicks start the ruler on a corner or an edge.
- The grid spaces it passes through are highlighted in your player color, as they are when you drag a token. Since v13 the Ruler tool draws only its line.

Hold Shift to measure without snapping, as before. It works on square and hex grids; gridless scenes have no snapping or highlight. A ruler hidden with Alt is only highlighted for you. Token drags are not changed, and pf2e's own ruler rules on square grids are kept.

### Classic Light and Sound Icons

![v14's lights and sounds next to the same lights and sounds with the classic icons](assets/previews/light-sound-icons.png)

Brings back the v13 icon for ambient lights and sounds: a square with a bulb or speaker at the light or sound's origin, instead of v14's small dot. It is easy to see and to click.

- The icon is crossed out while the light or sound is off, and red while it's hidden (turned off by right-click). A hover shows an orange border (red if hidden).
- Click the icon to select, drag it to move (every selected light or sound moves with it), double-click to configure, right-click to turn it on or off.
- v14's resize and rotate handles and its outline while hovered or selected are kept.
- A hidden light or sound always shows a dashed outline of where it would shine or be heard. v14 only shows it while hovered or selected.

### Classic Macro Bar

![The v14 macro hotbar above the v12-style macro bar](assets/previews/macro-bar.png)

Gives the macro hotbar the v12 look: square slots in one joined row with the number key in the top right corner, the lock and page controls in dark boxes on the right, and on the left the caret that slides the bar away and the button that opens the Macro Directory. The bar no longer fades with the rest of the v14 UI.

v14's Mute, Main Menu and Clear Hotbar buttons are kept, in a third box on the right. Clicking, right-clicking, dragging and the number keys work as in v14. On screens narrower than 1120px the slots split into two rows of five, as in v12.

As in v12, the bar sits at the bottom left, just right of the players list and level with its bottom, instead of in the middle of the screen. This replaces the position Classic UI's Adjust Hotbar setting gives it.

### Start With the Sidebar Expanded

![The collapsed v14 sidebar next to the sidebar expanded at load](docs/screenshots/sidebar-expanded.png)

The right sidebar starts expanded, showing the Chat tab, as it did before v13, instead of showing only its tab buttons. You can still collapse it.

### Choose Sidebar Tab Buttons

![All v14 sidebar tab buttons next to the Sidebar Tab Buttons window, with three buttons hidden](docs/screenshots/sidebar-tab-buttons.png)

Each user can choose which tab buttons the right sidebar shows, in **Configure Settings > Classic UI Plus > Sidebar Tab Buttons**. This menu is always there: nothing is hidden until a user chooses to, so it has no on/off setting. The expand/collapse caret can be hidden too. A hidden tab still works (its button just isn't shown), and if the active tab is hidden the sidebar switches to the first one that's shown. The Settings tab can't be hidden, because there would be no way back to this menu.

If you use Classic UI's Tabs On Top, the remaining buttons stretch to fill the row. You may want to lower its Sidebar Icons Per Row setting to match.

### Classic Pause Banner

![The v14 Game Paused banner next to the v12-style banner](assets/previews/pause-banner.png)

Brings back the v12 "Game Paused" banner: a 100px strip near the bottom of the screen with a small dark patch behind the words, the clockwork icon half-transparent and spinning behind the text, and "Game Paused" in the normal UI font. v14 instead puts a 180px band across the middle of the scene, with its pause icon above uppercase serif text, and pulses it.

PF2e Workbench's custom pause image, text and no-spin options still work with it.

## Turning features off

Each feature except Choose Sidebar Tab Buttons has an on/off setting in **Configure Settings > Classic UI Plus** (GM, for the whole world). Changing one asks you to reload.

The Scene Navigation, Measurement Controls, Ruler, Light and Sound Icons, Macro Bar and Pause Banner settings show the same before/after screenshot as this page, so you can see what each one changes. Click a screenshot to see it full size.

## Moving from the standalone modules

This module replaces Classic Scene Navigation and Classic Measurement Tools. Disable those two when you enable this one. If one of them is still active, its feature here stays off and the GM gets a warning.

Templates drawn with Classic Measurement Tools keep working, and its cone angle setting is copied over the first time a GM loads the world.
