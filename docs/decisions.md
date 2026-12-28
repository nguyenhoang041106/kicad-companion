# Decisions

Choices made while building, with the reason for each.

| Choice | Reason |
| --- | --- |
| Target KiCad 10 (manuals for 10.0, read in December 2026) | It is the current stable version. Version 11 was still in testing. |
| One HTML file, no framework, no network | It opens with a double-click and keeps working without the internet. |
| Lessons in own words, with a link to the manual for each | The manual is the authority. Its licence also asks for credit when text is reused. |
| Every hotkey in the lessons must be in `src/content/shortcuts.js`, every menu path in `src/content/menus.js` | Both lists were typed from the manuals. A test compares the lessons with them, so a slip fails the build. |
| Hotkeys that two parts of the manual disagree about are left out | The manual gives both H and Ctrl+H for cycling the layer display mode. A wrong flashcard is worse than a missing one. |
| The exercises use small checkers of their own | They follow the rules in the manual. The page says that they are not KiCad. |
| Turning the LED round gives a clean ERC in the exercise | KiCad cannot see that fault either. It is the most useful thing the exercise teaches. |
| No ready-made KiCad project files | They could not be opened in KiCad here, so they could not be checked. |
| The first board is the LED board from Hoàng's own course plan | It is real, small, and he plans to build it. |
| Progress stays in the browser (localStorage) | There is no account and no server. A file can be saved and opened to move it. |
