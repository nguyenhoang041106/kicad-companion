# KiCad companion

An offline page that teaches the whole KiCad 10 workflow, from an empty project to the files you send to a board maker. You read and practise here, then do the step in KiCad.

**It is not KiCad.** It does not run KiCad and cannot open or check your files. You need KiCad 10 itself, free from [kicad.org](https://www.kicad.org/).

![The DRC lesson with a board that has two faults](docs/drc-lesson.png)

*Drawn from the page's own code in a test, not a photo of a browser window.*

## Assumptions made while building

- KiCad **10** (manuals for 10.0, read in December 2026). In version 9 or 11 some menus and keys differ.
- A complete beginner in PCB design who understands basic circuits.
- Hand soldering and parts with legs for the first board.
- Windows with a normal keyboard. A Mac setting shows Cmd and Option.

More choices and their reasons are in [docs/decisions.md](docs/decisions.md).

## Try it

1. Open `kicad-companion.html` with a double-click. There is nothing to install.
2. Start lesson 1, or open lesson 13 and break a board.
3. Open **Shortcuts** and play one round.
4. Open **First board** beside KiCad and follow it.

## What is on the page

| Part | What it does |
| --- | --- |
| 16 lessons | Schematic (7), board (6), factory files (3). Each says what the step is for, shows it, lists common mistakes and gives steps to do in KiCad. |
| 8 exercises | Junctions, ERC, clearance, track width, placement, zones, DRC, checking an export |
| 80 quiz questions | Five per lesson, shuffled each time, with explanations. Four right answers complete a lesson. |
| Shortcut trainer | 120 default hotkeys. You press the real key. Missed ones come back the same day, known ones after 1 to 30 days. |
| First board | A 5 V LED board of 40 × 25 mm in 45 steps, each with its menu or key and what you should see |
| Guide and settings | Glossary, light and dark, Mac keys, progress saved to a file |

## What you learn here and what you do in KiCad

| Here | In KiCad |
| --- | --- |
| Why a step exists and what goes wrong | The step itself |
| Small simulations of ERC, DRC, zones and exports | The real checks, which know many more rules |
| The keys | Speed, which only comes from drawing boards |

## How it was checked

- Menus, hotkeys and the behaviour of the checks were typed from the official manuals. Tests make sure that each key and menu path in a lesson is in those lists.
- The LED board in the exercises has the same positions as the walkthrough. A test compares them.
- The track width follows IPC-2221 and is compared with values worked out separately.
- A separate reviewer compared the lessons, all quiz questions and the hotkeys with the manuals and tried to break the page. Its eleven findings are fixed.
- Tests open the page in jsdom, a browser without a screen, and use every part of it. `npm install`, then `npm test`.

## Limits

- **KiCad was not run.** The walkthrough was written from the manuals and from the positions in the footprint library. Nobody has clicked through it in KiCad yet. If a step does not match your screen, trust the screen.
- Not opened in a real browser with a screen during the build. The layout was checked on drawn still pictures at computer and phone width.
- There are no ready-made KiCad project files, because they could not be checked.
- Design rule numbers are comfortable values, not the numbers of a certain maker.
- Hierarchical sheets, custom symbols and footprints, differential pairs, simulation and controlled impedance are not covered.

## Licence

MIT, see [LICENSE](LICENSE). The lessons are written in own words from the KiCad documentation (CC-BY 3.0 or GPLv3), which is linked under each lesson. Not made or endorsed by the KiCad project.

[How it works](docs/how-it-works.md) · [Decisions](docs/decisions.md) · [Progress](PROGRESS.md)
