// The course in reading order.

import { SCHEMATIC_LESSONS } from './lessons-schematic.js';
import { BOARD_LESSONS } from './lessons-board.js';
import { FACTORY_LESSONS } from './lessons-factory.js';

export const MODULES = [
  { id: 'schematic', title: 'Schematic', about: 'From an empty project to a circuit that passes its checks' },
  { id: 'board', title: 'Board', about: 'Footprints, rules, placement, copper and the final check' },
  { id: 'factory', title: 'Factory', about: 'A last look, the files for the board maker and the parts list' },
];

export const LESSONS = [...SCHEMATIC_LESSONS, ...BOARD_LESSONS, ...FACTORY_LESSONS];

export const lessonsOf = (module) => LESSONS.filter((l) => l.module === module);
export const lessonById = (id) => LESSONS.find((l) => l.id === id);
