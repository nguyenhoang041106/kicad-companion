# How it works

## In one minute

The page is one HTML file. All lessons, pictures and programs are inside it. `tools/build.mjs` joins the files in `src/` into that one file, because a page opened from disk may not load separate modules.

| Folder | What is in it |
| --- | --- |
| `src/content` | Text as data: lessons, quizzes, hotkeys, menu paths, glossary, the first board |
| `src/labs` | The rules behind the exercises, without any page |
| `src/draw` | Pictures, drawn as SVG from numbers |
| `src/core` | Progress, quiz and repetition rules |
| `src/app` | The page itself |

## The mini ERC

A circuit is a list of pins with types (passive, power input, power output) and a list of connections. Wires join pins into groups with a union-find structure. Then a few rules run over each group: a lone pin is an error, a power input without a power output is an error, two outputs together are an error.

## The mini DRC

Pads and tracks are simple shapes with a width: a round shape is a line with a radius. The gap between two of them is the distance between their middle lines minus both radii. If the gap is smaller than the rule, that is a clearance violation. If it is below zero and the nets differ, it is a short.

To find missing connections, the check starts at one pad of a net and follows the tracks that touch it. Pads it never reaches are open.

## Track width

The formula from IPC-2221 is `I = k · ΔT^0.44 · A^0.725`, with the copper area `A` in square mils and `k` = 0.048 for outer layers, 0.024 for inner ones. The page solves it for `A` and divides by the copper thickness. For 1 A, 10 °C and 1 oz this gives 0.30 mm.

## The trainer

Every shortcut is a card in one of six boxes. A right answer moves it up one box, a miss sends it back to box 0. The box decides the waiting time: 0, 1, 3, 7, 14 or 30 days. A round takes due cards first, then new ones, easy before rare.

The page reads the key from the browser event. For letters it falls back to the physical key when a typing aid changes the letter.

## Questions you may be asked

**Why check the lessons with tests?**
A wrong hotkey in a lesson is a bug that no program would notice. All keys and menus stand in two lists typed from the manual, and a test fails if a lesson uses one that is not there.

**What does your DRC miss compared with KiCad?**
Almost everything that needs real shapes: polygons, arcs, solder mask, courtyards, annular rings, rules per net class. It has seven faults to show and is meant for learning.

**Why does a clean DRC not mean a good board?**
It compares the drawing with rules. It cannot know that a screw head touches a track, that a part has other pins, or that the LED is turned round.

**Why one HTML file?**
It works from a USB stick, without internet, and there is nothing to install or keep running.

**What happens if the saved data is broken?**
Every field is checked when it is read. Bad fields are dropped. If nothing can be read, the page starts fresh and keeps the old text.
