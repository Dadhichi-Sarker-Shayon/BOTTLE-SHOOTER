/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LevelConfig } from '../types';

export const LEVEL_PRESETS: LevelConfig[] = [
  {
    id: 1,
    name: 'Training Grounds',
    description: 'Aim and fire at stationary targets positioned on wooden desert shelves. Unlocks sliding speedways!',
    targetScore: 1000,
    maxTimeSeconds: 40,
    tntProbability: 0.05,
    speedyProbability: 0.0,
    heliumProbability: 0.0,
    spawnIntervalMs: 1400,
    horizontalMovement: false,
    thrownMode: false,
  },
  {
    id: 2,
    name: 'Sliding Speedways',
    description: 'The shelves are moving! Blue speedy bottles cruise laterally across the screen to test your leading aims.',
    targetScore: 1800,
    maxTimeSeconds: 45,
    tntProbability: 0.08,
    speedyProbability: 0.25,
    heliumProbability: 0.0,
    spawnIntervalMs: 1100,
    horizontalMovement: true,
    thrownMode: false,
  },
  {
    id: 3,
    name: 'Desert Clay Launch',
    description: 'No shelves here! Bottles are catapulted high into the air. Shoot them midflight in a true skeet action.',
    targetScore: 2500,
    maxTimeSeconds: 45,
    tntProbability: 0.1,
    speedyProbability: 0.15,
    heliumProbability: 0.2,
    spawnIntervalMs: 950,
    horizontalMovement: false,
    thrownMode: true,
  },
  {
    id: 4,
    name: 'TNT Volatile Minefield',
    description: 'A chaotic, explosive mix. Detonate explosive red barrels to shatter nearby bottles in cascading chain reactions!',
    targetScore: 3500,
    maxTimeSeconds: 45,
    tntProbability: 0.3,
    speedyProbability: 0.25,
    heliumProbability: 0.15,
    spawnIntervalMs: 800,
    horizontalMovement: true,
    thrownMode: false,
  },
  {
    id: 5,
    name: 'The Endless Bottle Hunt',
    description: 'The ultimate survival test. Speed increases, ammo limits tighten, and bottles launch faster and faster. Try to set a new global High Score!',
    targetScore: 999999, // Essentially endless
    maxTimeSeconds: 99999, // Endless
    tntProbability: 0.2,
    speedyProbability: 0.35,
    heliumProbability: 0.25,
    spawnIntervalMs: 750,
    horizontalMovement: true,
    thrownMode: true, // Both rolling and thrown bottles can spawn!
  },
];
