// The course in reading order.

import { SCHEMATIC_LESSONS } from './lessons-schematic.js';

export const MODULES = [
  { id: 'schematic', title: 'Schematic', about: 'From an empty project to a circuit that passes its checks' },
];

export const LESSONS = [...SCHEMATIC_LESSONS];

export const lessonsOf = (module) => LESSONS.filter((l) => l.module === module);
export const lessonById = (id) => LESSONS.find((l) => l.id === id);
