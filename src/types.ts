/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Types, Enums and Interfaces representing the game state

export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAMEOVER = 'GAMEOVER',
  LEVEL_COMPLETE = 'LEVEL_COMPLETE',
}

export enum BottleType {
  STANDARD = 'STANDARD',     // Green - basic bottle, 100 points
  SPEEDY = 'SPEEDY',         // Blue - moves faster, 200 points
  GOLDEN = 'GOLDEN',         // Yellow/Gold - grants extra bullet + fever, 400 points
  TNT = 'TNT',               // Dark Red - detonates and shatters nearby bottles!
  HELIUM = 'HELIUM',         // Purple - floats upward slowly, 300 points
}

export interface Bottle {
  id: string;
  x: number;               // Current X position
  y: number;               // Current Y position
  width: number;
  height: number;
  type: BottleType;
  color: string;           // CSS color parsed in Canvas
  intact: boolean;
  opacity: number;         // For spawn/fade effects
  
  // Physics & Motion constants
  vx: number;              // Horizontal velocity
  vy: number;              // Vertical velocity
  gravity: boolean;        // Whether affected by gravity (for thrown bottles)
  
  // Shelving/patrol mechanics (for Level 2 and up)
  isMoving: boolean;
  startX: number;
  startY: number;
  patrolRange: number;
  speed: number;
  angle: number;           // Rotation angle for visual polish
  rotationSpeed: number;   // Rotation velocity
  floatOffset: number;     // Floating pattern off-phase
  
  // Hit stats
  scoreValue: number;
  hitSoundPitch: number;   // Visualizing custom feedback
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  shape: 'shard' | 'circle' | 'tnt_spark' | 'smoke' | 'shell_casing';
  rotation: number;
  rotationSpeed: number;
  alpha: number;
  gravity: number;
  friction: number;
  decay: number;
}

export interface BulletTrail {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  alpha: number;
  width: number;
  color: string;
}

export interface ScoringPopup {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
  fontSize: number;
  alpha: number;
  vy: number; // Floating upwards velocity
}

export interface GameStats {
  score: number;
  highScore: number;
  bulletsShot: number;
  bottlesDestroyed: number;
  consecutiveHits: number;
  maxCombo: number;
  level: number;
}

export interface LevelConfig {
  id: number;
  name: string;
  description: string;
  targetScore: number;       // Score needed of overall points or this level
  maxTimeSeconds: number;    // Time limit
  tntProbability: number;    // Chance of TNT bottle spawning
  speedyProbability: number; // Chance of fast blue bottles
  heliumProbability: number; // Chance of helium flying bottles
  spawnIntervalMs: number;   // Speed of new bottle arrivals
  horizontalMovement: boolean;
  thrownMode: boolean;       // Bottles thrown from corners of screen (skeet)
}
