// Lessons 14 to 16: the last look, the factory files and the order.
// Text marks: **bold**, `code`, [[key]], {Menu > Item}.

const PCB = 'https://docs.kicad.org/10.0/en/pcbnew/pcbnew.html';
const SCH = 'https://docs.kicad.org/10.0/en/eeschema/eeschema.html';
const GERB = 'https://docs.kicad.org/10.0/en/gerbview/gerbview.html';

export const FACTORY_LESSONS = [
  {
    id: 'view3d', module: 'factory', title: 'Finish the print and look in 3D',
    purpose: 'Text on the board helps you while you solder and years later. The 3D view shows mistakes that are easy to miss in a flat drawing.',
    goals: ['Add text that can be read after soldering', 'Use the 3D view as a check', 'Go through a last list before the export'],
    blocks: [
      { fig: 'board' },
      { h: 'Silkscreen' },
      { p: 'The **silkscreen** is the printed layer, `F.Silkscreen` on the front and `B.Silkscreen` on the back. Good things to print: the name of every connector pin, plus and minus, the board name, a version and the date.' },
      { ul: ['Make text at least 1.0 mm high with lines of 0.15 mm. Smaller text gets blurred.', 'Keep it off pads. The factory removes print from bare copper.', 'Put references beside the part, not under it.'] },
      { h: 'The 3D Viewer' },
      { p: 'Open it with [[Alt+3]]. Drag to turn the board. The board is drawn from your real outline, holes and copper. The parts are ready-made models from the library, so a missing model says nothing about the board itself.' },
      { ul: ['Do the plugs open towards the outside of the board?', 'Does anything tall stand in the way of a screwdriver?', 'Is the flat side of the LED where the print shows it?', 'Is every hole in the right place?'] },
      { h: 'Before you export' },
      { ol: ['Fill all zones and run DRC. Zero errors, and every warning understood.', 'The version on the silkscreen is right.', 'The paper print at 1:1 fits the real parts.', 'Every connector pin has been compared with the thing that plugs into it.', 'Someone else, or you on the next day, has read the schematic once more.'] },
    ],
    steps: [
      { do: 'Choose the layer `F.Silkscreen` and write `+5V` and `GND` beside the pins of J1.', key: 'Ctrl+Shift+T', see: 'Light text beside the connector.' },
      { do: 'Add the board name, `v1.0` and the date.', key: 'Ctrl+Shift+T' },
      { do: 'Move references that lie on pads or under parts.', key: 'M' },
      { do: 'Look at the board from above and below.', key: 'Alt+3', menu: 'View > 3D Viewer', see: 'In the viewer, Z shows the top and Shift+Z the bottom.' },
    ],
    mistakes: [
      { what: 'No marks at the power connector.', see: 'Two years later you guess, and guess wrong.', fix: 'Print plus and minus next to the pins.' },
      { what: 'Trusting the 3D model of a part you did not check.', see: 'The model looks right, and the real part has other pins.', fix: 'Use the datasheet and the paper print. The model is only a picture.' },
    ],
    sources: [{ title: 'PCB Editor: 3D Viewer, Text and graphics', url: PCB }],
  },
  {
    id: 'gerbers', module: 'factory', title: 'Export Gerber and drill files',
    purpose: 'Most factories do not want your KiCad project. They want one picture per layer and a list of holes. These files are the board, so check them and not only the layout.',
    goals: ['Say what each file is for', 'Export the full set for a two-layer board', 'Find a missing file before the factory does'],
    blocks: [
      { h: 'One file per layer' },
      { table: { head: ['Layer', 'What the factory does with it'], rows: [
        ['`F.Cu`, `B.Cu`', 'Copper on the front and on the back'],
        ['`F.Mask`, `B.Mask`', 'Openings in the coloured lacquer. Copper stays bare there.'],
        ['`F.Silkscreen`, `B.Silkscreen`', 'Printed text and outlines'],
        ['`Edge.Cuts`', 'Where the board is cut out'],
        ['`.drl` files', 'Position and size of every hole. Plated and unplated holes come as two files.'],
        ['`F.Paste`, `B.Paste`', 'Only for a solder paste stencil with surface-mount parts'],
      ] } },
      { h: 'Exporting' },
      { p: 'Open {File > Fabrication Outputs > Gerbers (.gbr)…}. It is the same window as {File > Plot…}, already set to Gerber.' },
      { ul: ['Set an output folder of its own, for example `gerbers/`.', 'Tick the layers from the table under **Include Layers**.', 'Turn **Plot drawing sheet** off, or the frame of the page ends up on your board.', 'Leave **Check zone fills before plotting** on.', 'Click **Plot**, then **Generate Drill Files…**.'] },
      { p: 'In the drill window keep the **Excellon** format. Choose the same origin for drills and Gerbers. The defaults match.' },
      { warn: 'Many makers publish their own list of settings for KiCad. If it differs from this lesson, follow the maker.' },
      { h: 'Look at what you made' },
      { p: 'Open the files in the **Gerber Viewer** from the KiCad project window. It shows them as the factory gets them. Practise on this export, which has a fault.' },
      { lab: 'gerbers' },
    ],
    steps: [
      { do: 'Open the plot window and choose the seven layers from the table: two copper, two mask, two silkscreen, `Edge.Cuts`.', menu: 'File > Fabrication Outputs > Gerbers (.gbr)…' },
      { do: 'Set the folder `gerbers/` and click **Plot**.', see: 'One line per file in the message area, no errors.' },
      { do: 'Click **Generate Drill Files…** and generate them into the same folder.', see: 'Two `.drl` files, one for plated and one for unplated holes.' },
      { do: 'Load all files in the Gerber Viewer and switch the layers on and off.', see: 'Holes in the middle of the pads, copper inside the outline, text readable.' },
      { do: 'Zip the folder.' },
    ],
    mistakes: [
      { what: 'Forgetting the drill files.', see: 'The factory asks, or makes a board without holes.', fix: 'Plot and drill are two separate buttons. Press both.' },
      { what: 'Leaving out `Edge.Cuts`.', see: 'The upload page cannot tell how large the board is.', fix: 'Tick it in the layer list.' },
      { what: 'Changing the board and sending the old zip.', see: 'You receive the board from last week.', fix: 'After any change: fill, DRC, plot, drill, look, zip.' },
      { what: 'Choosing one origin for Gerbers and another one for drills.', see: 'All holes are shifted by the same distance.', fix: 'Use the same origin in both windows and look at the result in the Gerber Viewer.' },
    ],
    sources: [{ title: 'PCB Editor: Plotting, Drill files', url: PCB }, { title: 'Gerber Viewer', url: GERB }],
  },
  {
    id: 'order', module: 'factory', title: 'Parts list and order',
    purpose: 'The Gerbers get you a bare board. The bill of materials gets you the parts that go on it.',
    goals: ['Export a parts list', 'Know when you need a placement file', 'Fill in an order form without guessing'],
    blocks: [
      { h: 'Bill of materials' },
      { p: 'The **BOM** comes from the schematic. Open {Tools > Generate Bill of Materials…} in the Schematic Editor. The **Edit** tab decides which columns and groups you get. The **Export** tab decides the format. The preset "Grouped By Value and Footprint" puts equal parts on one line with their quantity, which is what a shop needs.' },
      { p: 'Add your own columns, for example the shop\'s order number, as fields of the symbols. Then the list is right each time you export it.' },
      { h: 'Placement file' },
      { p: 'A machine that puts parts on the board needs their positions. If the factory also assembles the board, export {File > Fabrication Outputs > Component Placement (.pos, .gbr)…}. If you solder by hand, you do not need it.' },
      { h: 'The order form' },
      { table: { head: ['Question', 'Usual answer for a first board'], rows: [
        ['Layers', '2'],
        ['Thickness', '1.6 mm'],
        ['Copper weight', '1 oz (35 µm)'],
        ['Surface finish', 'HASL is the cheap one. The lead-free version is kinder to you.'],
        ['Solder mask colour', 'Green is often the fastest'],
        ['Quantity', 'Often a minimum of 5'],
        ['Size', 'Must match what you drew. If not, stop.'],
      ] } },
      { p: 'Compare the preview on the maker\'s page with your Gerber Viewer. Then check shipping and import costs, because they are often higher than the price of the boards.' },
      { h: 'When the boards arrive' },
      { ol: ['Look at one board and measure from +5V to GND with a multimeter. There must be no short.', 'Solder the lowest parts first: resistors, then the LED, then the connector.', 'Measure again before you connect power.', 'The first time, use a supply with a current limit if you have one.'] },
    ],
    steps: [
      { do: 'Export the parts list from the Schematic Editor.', menu: 'Tools > Generate Bill of Materials…', see: 'A file with one line each for R1, D1 and J1.' },
      { do: 'Check that the mounting holes are not on a shopping list. If they are, tick "Exclude from BOM" in the properties of the symbols.', key: 'E' },
      { do: 'Compare each line with the part you plan to buy: value, size, leg distance.' },
      { do: 'Upload the zip to a maker of your choice and compare the size and the picture with your board.', why: 'Looking costs nothing. Order only once everything matches.' },
    ],
    mistakes: [
      { what: 'Ordering parts from memory instead of from the BOM.', see: 'One part is missing, and shipping costs more than the part.', fix: 'Order from the list and buy one or two spares.' },
      { what: 'Using the BOM of the PCB Editor.', see: 'It is an older export with fewer options.', fix: 'Export the BOM from the Schematic Editor.' },
      { what: 'Accepting the order form\'s defaults without reading them.', see: 'The wrong thickness, or an extra you did not want.', fix: 'Compare every line with your own notes.' },
    ],
    sources: [{ title: 'Schematic Editor: Generating a bill of materials', url: SCH }, { title: 'PCB Editor: Component placement files', url: PCB }],
  },
];
