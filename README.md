# Classic UI Plus

More pre-v14 interface for Foundry VTT v14. It's meant to be used alongside [Classic UI](https://gitlab.com/mxzf/classic-ui) and adds features that Classic UI doesn't cover. You can turn each feature off in the module settings.

## Features

### Classic Scene Navigation

Brings back the v12 scene navigation bar: a horizontal row of scene tabs across the top of the screen, in navigation order, with the caret button that slides the whole bar up and down.

- Scenes stay in their navigation order. The active and viewed scenes aren't moved to the front.
- The active scene has a bullseye icon. The scene you're viewing is outlined in orange. GM-only scenes are purple.
- Each tab shows player pips (the first letter of each player's name, on their color) for the players viewing that scene.
- Right-click menu (GM): v12's Activate, Configure, Scene Notes, Preload Scene and Toggle Navigation, plus v14's View and Pull Everyone.
- GMs can drag tabs to reorder them.

If the scene you're viewing has more than one Level (new in v14), its levels appear as a second row of tabs below the scenes. Click one to switch to it, or right-click it to view, pull everyone to, configure or preload that level.

Monk's Scene Navigation also replaces the navigation bar, so don't run both.

### Classic Measurement Controls

Brings back the pre-v14 Measurement Controls menu (circle, cone, rectangle, ray). The templates it draws are Regions in core template mode, so they highlight the grid spaces they cover like the old Measured Templates did.

- Drag sizing and snapping, rotation with Ctrl/Shift + mouse wheel, and the template control icon work as in v13 (including pf2e's v13 rules on square grids).
- Hold Alt while drawing, or right-click a template's icon, to hide it from other players.
- The cone angle is a setting: 90 degrees for pf2e by default, 53.13 otherwise.

## Moving from the standalone modules

This module replaces Classic Scene Navigation and Classic Measurement Tools. Disable those two when you enable this one. If one of them is still active, its feature here stays off and the GM gets a warning.

Templates drawn with Classic Measurement Tools keep working, and its cone angle setting is copied over the first time a GM loads the world.

## Install

```
https://github.com/MindlessReader/classic-ui-plus/releases/latest/download/module.json
```
