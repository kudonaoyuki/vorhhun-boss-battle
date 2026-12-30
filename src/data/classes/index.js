// Playable class registry
import { KNIGHT_CLASS } from './knight.js';
import { SAMURAI_CLASS } from './samurai.js';
import { NINJA_CLASS } from './ninja.js';

export const CLASSES = {
  knight: KNIGHT_CLASS,
  samurai: SAMURAI_CLASS,
  ninja: NINJA_CLASS,
};

export const CLASS_LIST = [KNIGHT_CLASS, SAMURAI_CLASS, NINJA_CLASS];

export function getClassById(id) {
  return CLASSES[id] || KNIGHT_CLASS;
}
