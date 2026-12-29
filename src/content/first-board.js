// The guided first board: a 5 V LED board, 40 x 25 mm.
// Same step fields as in the lessons: do, key, menu, why, see.

export const PARTS = {
  head: ['Ref', 'Part', 'Symbol', 'Footprint'],
  rows: [
    ['J1', '2-pin header, 5 V in', '`Connector:Conn_01x02_Pin`', '`Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical`'],
    ['R1', '330 Ω resistor, 1/4 W', '`Device:R`', '`Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal`'],
    ['D1', 'Red LED, 5 mm', '`Device:LED`', '`LED_THT:LED_D5.0mm`'],
    ['H1, H2', 'M3 mounting holes', '`Mechanical:MountingHole`', '`MountingHole:MountingHole_3.2mm_M3`'],
  ],
};

export const POSITIONS = {
  head: ['Ref', 'X', 'Y', 'Angle'],
  rows: [['H1', '104', '104', '0'], ['H2', '136', '121', '0'], ['J1', '104', '111', '0'], ['R1', '111', '111', '0'], ['D1', '130.04', '111', '180']],
};

export const FIRST_BOARD = [
  { id: 'project', title: 'Make the project', lesson: 'project', editor: 'KiCad project window', steps: [
    { do: 'Create a project named `led-board` in a folder of its own.', menu: 'File > New Project', see: 'A schematic file and a board file with the same name.' },
    { do: 'Open the Schematic Editor from the project window.', see: 'An empty sheet with a frame.' },
  ] },
  { id: 'parts', title: 'Place the parts', lesson: 'symbols', editor: 'Schematic Editor', steps: [
    { do: 'Place `Conn_01x02_Pin`, `R` and `LED`, from left to right.', key: 'A', see: 'Three symbols.' },
    { do: 'Place `MountingHole` twice, somewhere at the side.', key: 'A', why: 'They have no wires, but this way they reach the board and stay there.' },
    { do: 'Give the resistor the value 330.', key: 'V' },
    { do: 'Turn the LED so that its anode, pin 2, points to the resistor and its cathode, pin 1, points down or right.', key: 'R', why: 'Current has to go in at the anode. The triangle in the symbol points from anode to cathode.' },
  ] },
  { id: 'wires', title: 'Connect them', lesson: 'wiring', editor: 'Schematic Editor', steps: [
    { do: 'Place the power symbols `+5V` and `GND`.', key: 'P' },
    { do: 'Wire J1 pin 1 to `+5V` and on to R1 pin 1.', key: 'W', see: 'The small circles at the pins disappear.' },
    { do: 'Wire R1 pin 2 to D1 pin 2, the anode.', key: 'W' },
    { do: 'Name that wire `LED_A`.', key: 'L', why: 'A name you chose is easier to find in a list than one that KiCad made up.' },
    { do: 'Wire D1 pin 1 and J1 pin 2 to `GND`.', key: 'W' },
    { do: 'Place one `PWR_FLAG` on `+5V` and one on `GND`.', key: 'P', why: 'Power comes in through a plain connector. The flags tell ERC so.' },
  ] },
  { id: 'erc', title: 'Number and check', lesson: 'erc', editor: 'Schematic Editor', steps: [
    { do: 'Look at the references. If one still shows a question mark, run **Annotate Schematic** from the top toolbar.', see: 'J1, R1, D1, H1, H2.' },
    { do: 'Run ERC with its button in the top toolbar.', see: 'No errors.' },
    { do: 'Follow the current with your finger: J1 pin 1, R1, D1 anode, D1 cathode, J1 pin 2.', why: 'ERC does not notice an LED that is the wrong way round.' },
    { do: 'Save.', key: 'Ctrl+S' },
  ] },
  { id: 'footprints', title: 'Assign footprints', lesson: 'footprints', editor: 'Schematic Editor', steps: [
    { do: 'Open the list and assign the footprints from the parts table above.', menu: 'Tools > Assign Footprints…', see: 'A footprint behind every reference.' },
    { do: 'Click **Apply, Save Schematic & Continue**, then **OK**.' },
  ] },
  { id: 'rules', title: 'Set the rules', lesson: 'boardsetup', editor: 'PCB Editor', steps: [
    { do: 'Open the board from the project window, then its setup.', menu: 'File > Board Setup…' },
    { do: 'Check that there are 2 copper layers.', menu: 'Board Setup > Board Stackup > Physical Stackup' },
    { do: 'Set minimum clearance 0.2, minimum track width 0.2, copper to edge 0.5 and minimum hole 0.3 mm.', menu: 'Board Setup > Design Rules > Constraints', why: 'These are comfortable numbers. Compare them with your maker\'s page.' },
    { do: 'Set the Default class to 0.25 mm tracks. Add a class Power with 0.8 mm tracks and assign `+5V` and `GND` to it.', menu: 'Board Setup > Design Rules > Net Classes' },
    { do: 'Bring the parts in. Click **Update PCB**, then **Close**, then click once on the sheet.', key: 'F8', menu: 'Tools > Update PCB from Schematic…', see: 'Five footprints and thin ratsnest lines.' },
  ] },
  { id: 'place', title: 'Edge and placement', lesson: 'placement', editor: 'PCB Editor', table: POSITIONS, tableTitle: 'Positions in mm', steps: [
    { do: 'Switch the units to millimetres if needed.', key: 'Ctrl+U', see: 'mm in the bar at the bottom.' },
    { do: 'Choose the layer `Edge.Cuts` and draw a rectangle from X 100, Y 100 to X 140, Y 125.', why: 'The numbers at the bottom show where the mouse is. They count from the corner of the sheet, and Y grows downwards.', see: 'A closed rectangle, 40 × 25 mm.' },
    { do: 'Give every part its place from the table below. Point at it, open its properties and type X, Y and the angle.', key: 'E', see: 'H1 and H2 in two corners, and J1, R1, D1 in a row.' },
    { do: 'Check that the line from R1 goes to the near pad of D1, and that this pad is number 2.', see: 'Two short ratsnest lines and one long one for GND.' },
    { do: 'Look at it in 3D.', key: 'Alt+3' },
  ] },
  { id: 'route', title: 'Route two tracks', lesson: 'routing', editor: 'PCB Editor', steps: [
    { do: 'Go to the front copper layer.', key: 'PgUp' },
    { do: 'Route `+5V` from J1 pin 1 to R1 pin 1.', key: 'X', see: 'A wide track, 0.8 mm. If it is thin, choose the net class width in the top toolbar.' },
    { do: 'Route `LED_A` from R1 pin 2 to D1 pin 2.', key: 'X', see: 'A track of 0.25 mm. Only GND is still open.' },
  ] },
  { id: 'zone', title: 'Ground zone and DRC', lesson: 'zones', editor: 'PCB Editor', steps: [
    { do: 'Draw a zone on `B.Cu` with the net `GND` around the whole board.', key: 'Ctrl+Shift+Z' },
    { do: 'Fill it.', key: 'B', see: 'Blue copper with spokes to J1 pin 2 and D1 pin 1. No ratsnest lines left.' },
    { do: 'Run DRC with both options ticked: refill zones, and parity with the schematic.', menu: 'Inspect > Design Rules Checker', see: 'No errors, and nothing under Unconnected Items. If a warning says that silkscreen is clipped by the board edge, a name such as H1 hangs over it. Move the name inwards with M.' },
  ] },
  { id: 'print', title: 'Text and last look', lesson: 'view3d', editor: 'PCB Editor', steps: [
    { do: 'Choose `F.Silkscreen` and write `+5V` and `GND` beside J1, and `LED board v1.0` in a free corner. Height 1.0 mm, thickness 0.15 mm.', key: 'Ctrl+Shift+T' },
    { do: 'Run DRC again.', menu: 'Inspect > Design Rules Checker', why: 'Text can land on a pad.' },
    { do: 'Print the board at 1:1 on paper and push the parts through it.' },
  ] },
  { id: 'files', title: 'Files for the factory', lesson: 'gerbers', editor: 'PCB Editor', steps: [
    { do: 'Plot `F.Cu`, `B.Cu`, `F.Mask`, `B.Mask`, `F.Silkscreen`, `B.Silkscreen` and `Edge.Cuts` into the folder `gerbers/`.', menu: 'File > Fabrication Outputs > Gerbers (.gbr)…' },
    { do: 'Generate the drill files into the same folder.', menu: 'File > Fabrication Outputs > Drill Files (.drl)…', see: 'Seven Gerber files and two drill files. A job file may lie beside them.' },
    { do: 'Open everything in the Gerber Viewer.', see: '6 plated holes in the pads and 2 larger holes for the screws.' },
    { do: 'Export the parts list from the Schematic Editor.', menu: 'Tools > Generate Bill of Materials…' },
  ] },
  { id: 'build', title: 'Order, solder, light', lesson: 'order', editor: 'Your desk', steps: [
    { do: 'Zip the folder `gerbers/` and upload it to a maker. Compare size and picture before you pay.', why: 'This step costs money, so it is fine to stop here. You have already practised the whole route.' },
    { do: 'Measure from `+5V` to `GND` on the bare board.', see: 'No short.' },
    { do: 'Solder R1, then D1, then J1. The flat side of the LED goes to the flat side of the print.' },
    { do: 'Connect 5 V the right way round.', see: 'The LED lights. The current is (5 V − 2 V) / 330 Ω, about 9 mA.' },
  ] },
];
