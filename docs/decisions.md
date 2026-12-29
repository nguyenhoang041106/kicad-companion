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
| The first board is a 5 V LED board with two parts and a connector | It is small, cheap to make, and still needs every step from schematic to factory files. |
| Progress stays in the browser (localStorage) | There is no account and no server. A file can be saved and opened to move it. |
| A lesson is complete with 4 of 5 right answers, and the best try counts | Reading is not proof. A quiz that must be perfect only trains memory for the wording. |
| The trainer asks for the real key press, and falls back to four answers on touch screens and for keys that browsers keep | Fingers should learn the keys. Ctrl+T would open a tab instead of answering. |
| Missed cards return in the same round, known cards after 1, 3, 7, 14 and 30 days | A simple Leitner box. It needs no tuning and is easy to explain. |
| In the DRC exercise a track under a screw head passes the check | KiCad does not know the screw either. It shows why a clean report is not the end. |
| The page asks before a file or a delete replaces progress, and saved files carry a mark | The review showed that another app's file could wipe everything. |
| The page reads the saved progress again when its tab comes to the front | Two open tabs used to overwrite each other. |
| The calculator never recommends less than 0.15 mm | Heat may allow a thinner track, but many makers cannot make it. |
