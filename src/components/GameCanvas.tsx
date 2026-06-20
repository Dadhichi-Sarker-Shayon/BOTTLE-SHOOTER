/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { GameState, BottleType, Bottle, Particle, BulletTrail, ScoringPopup, LevelConfig } from '../types';
import { gameAudio } from '../utils/audio';

interface GameCanvasProps {
  gameState: GameState;
  activeLevel: LevelConfig;
  bulletsLeft: number;
  setBulletsLeft: React.Dispatch<React.SetStateAction<number>>;
  score: number;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  setStrikes: React.Dispatch<React.SetStateAction<number>>;
  strikes: number;
  maxStrikes: number;
  combo: number;
  setCombo: React.Dispatch<React.SetStateAction<number>>;
  maxCombo: number;
  setMaxCombo: React.Dispatch<React.SetStateAction<number>>;
  onReloadStart: () => void;
  isReloading: boolean;
  onGameOver: () => void;
  onLevelComplete: () => void;
}

// Fixed design coordinates for consistency regardless of view sizing
const VIRTUAL_WIDTH = 1000;
const VIRTUAL_HEIGHT = 600;

export default function GameCanvas({
  gameState,
  activeLevel,
  bulletsLeft,
  setBulletsLeft,
  score,
  setScore,
  setStrikes,
  strikes,
  maxStrikes,
  combo,
  setCombo,
  maxCombo,
  setMaxCombo,
  onReloadStart,
  isReloading,
  onGameOver,
  onLevelComplete,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  
  // Game state references to avoid stale closures in requestAnimationFrame loop
  const stateRef = useRef({
    gameState,
    bulletsLeft,
    activeLevel,
    isReloading,
    strikes,
    score,
    combo,
    maxCombo,
    spawnTimer: 0,
    lastFrameTime: 0,
    mouseX: VIRTUAL_WIDTH / 2,
    mouseY: VIRTUAL_HEIGHT / 2,
    isPointerDown: false,
    shootFlashTime: 0,
    screenShake: 0,
    cloudOffset1: 0,
    cloudOffset2: 250,
  });

  // Keep references in sync
  useEffect(() => {
    stateRef.current.gameState = gameState;
    stateRef.current.bulletsLeft = bulletsLeft;
    stateRef.current.activeLevel = activeLevel;
    stateRef.current.isReloading = isReloading;
    stateRef.current.strikes = strikes;
    stateRef.current.score = score;
    stateRef.current.combo = combo;
    stateRef.current.maxCombo = maxCombo;
  }, [gameState, bulletsLeft, activeLevel, isReloading, strikes, score, combo, maxCombo]);

  // Entities arrays
  const bottlesRef = useRef<Bottle[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const trailsRef = useRef<BulletTrail[]>([]);
  const popupsRef = useRef<ScoringPopup[]>([]);

  // Local recoil animation of the pistol
  const [pistolRecoil, setPistolRecoil] = useState(0);

  // Resize canvas display mapping
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const rect = container.getBoundingClientRect();
      // Set visual width and height matching container, while drawing resolution is locked
      canvas.width = VIRTUAL_WIDTH;
      canvas.height = VIRTUAL_HEIGHT;
    };

    handleResize();

    const observer = new ResizeObserver(() => {
      handleResize();
    });
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  // Set up game loop
  useEffect(() => {
    let animId: number;

    // Prefill some bottles on startup if not in THROWN mode
    if (gameState === GameState.PLAYING) {
      bottlesRef.current = [];
      particlesRef.current = [];
      trailsRef.current = [];
      popupsRef.current = [];
      stateRef.current.spawnTimer = 0;
      
      if (!activeLevel.thrownMode) {
        // Spawn 4 initial bottles nicely lined up
        const initialPositions = [
          { x: 150, y: 170, shelf: 0 },
          { x: 450, y: 170, shelf: 0 },
          { x: 750, y: 170, shelf: 0 },
          { x: 300, y: 320, shelf: 1 },
          { x: 600, y: 320, shelf: 1 },
          { x: 200, y: 450, shelf: 2 },
          { x: 500, y: 450, shelf: 2 },
          { x: 800, y: 450, shelf: 2 },
        ];

        initialPositions.forEach((pos, i) => {
          // Choose type
          let type = BottleType.STANDARD;
          const rand = Math.random();
          if (rand < activeLevel.tntProbability) {
            type = BottleType.TNT;
          } else if (rand < activeLevel.tntProbability + activeLevel.speedyProbability) {
            type = BottleType.SPEEDY;
          }

          bottlesRef.current.push(createBottle(pos.x, pos.y, type));
        });
      }
    }

    const loop = (timestamp: number) => {
      const state = stateRef.current;
      if (!state.lastFrameTime) {
        state.lastFrameTime = timestamp;
      }
      
      const dt = Math.min((timestamp - state.lastFrameTime) / 1000, 0.1); // Cap deltaTime to handle tab switching
      state.lastFrameTime = timestamp;

      // Update positions & animations
      if (state.gameState === GameState.PLAYING) {
        updateGame(dt);
      } else {
        // Just animate background clouds & particles in menus
        updateBackgroundOnly(dt);
      }

      // Draw everything
      drawGame();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(animId);
    };
  }, [gameState, activeLevel.id]);

  // Create customized bottle object
  const createBottle = (x: number, y: number, type: BottleType, forceThrown: boolean = false): Bottle => {
    let color = '#3a833c'; // green
    let speed = 0;
    let scoreValue = 100;
    let pitch = 1.0;
    let width = 28;
    let height = 75;

    switch (type) {
      case BottleType.SPEEDY:
        color = '#38bdf8'; // blue speed
        speed = 100 + Math.random() * 80;
        scoreValue = 200;
        pitch = 1.3;
        break;
      case BottleType.GOLDEN:
        color = '#f59e0b'; // amber golden
        speed = 130 + Math.random() * 50;
        scoreValue = 400;
        pitch = 1.6;
        break;
      case BottleType.TNT:
        color = '#ef4444'; // deep red
        speed = 60 + Math.random() * 40;
        scoreValue = 150;
        pitch = 0.6;
        width = 44; // Crate shaped
        height = 44;
        break;
      case BottleType.HELIUM:
        color = '#a855f7'; // purple balloon bottle
        speed = 50 + Math.random() * 30;
        scoreValue = 300;
        pitch = 1.4;
        break;
      default:
        break;
    }

    // Set horizontal movement direction
    const patrolRange = 150 + Math.random() * 200;
    const isMoving = stateRef.current.activeLevel.horizontalMovement && type !== BottleType.TNT;
    
    // Set thrown physics initial variables
    let vx = 0;
    let vy = 0;
    let gravity = false;

    if (forceThrown || stateRef.current.activeLevel.thrownMode) {
      gravity = true;
      const launchLeft = Math.random() > 0.5;
      if (launchLeft) {
        x = 50 + Math.random() * 100;
        y = VIRTUAL_HEIGHT;
        vx = 220 + Math.random() * 190;
        vy = -550 - Math.random() * 180;
      } else {
        x = VIRTUAL_WIDTH - 150 + Math.random() * 100;
        y = VIRTUAL_HEIGHT;
        vx = -220 - Math.random() * 190;
        vy = -550 - Math.random() * 180;
      }
      isMoving; // preserve value
    }

    return {
      id: Math.random().toString(36).substr(2, 9),
      x,
      y,
      width,
      height,
      type,
      color,
      intact: true,
      opacity: 1,
      vx,
      vy,
      gravity,
      isMoving: isMoving && !gravity,
      startX: x,
      startY: y,
      patrolRange,
      speed: speed || (isMoving ? 80 + Math.random() * 60 : 0),
      angle: 0,
      rotationSpeed: gravity ? (Math.random() * 2 - 1) * 3 : 0,
      floatOffset: Math.random() * Math.PI * 2,
      scoreValue,
      hitSoundPitch: pitch,
    };
  };

  // Trigger screen-shake
  const addScreenShake = (amount: number) => {
    stateRef.current.screenShake = Math.min(stateRef.current.screenShake + amount, 25);
  };

  // Generate explosion shrapnel & dust
  const triggerExplosionAt = (ex: number, ey: number, radius: number = 180) => {
    gameAudio.playExplosion();
    addScreenShake(18);

    // Spawn rich fire particles
    const sparksCount = 45;
    for (let i = 0; i < sparksCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 100 + Math.random() * 400;
      particlesRef.current.push({
        id: Math.random().toString(36).substr(2, 9),
        x: ex,
        y: ey,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (100 + Math.random() * 150),
        size: 3 + Math.random() * 7,
        color: i % 3 === 0 ? '#f59e0b' : i % 3 === 1 ? '#ef4444' : '#f97316',
        shape: Math.random() > 0.4 ? 'tnt_spark' : 'circle',
        rotation: Math.random() * Math.PI,
        rotationSpeed: (Math.random() * 2 - 1) * 5,
        alpha: 1,
        gravity: 120 + Math.random() * 150,
        friction: 0.96,
        decay: 1.2 + Math.random() * 1.5,
      });
    }

    // Spawn massive cloud puff particles
    const smokeCount = 12;
    for (let i = 0; i < smokeCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * 40;
      particlesRef.current.push({
        id: Math.random().toString(36).substr(2, 9),
        x: ex + Math.cos(angle) * dist,
        y: ey + Math.sin(angle) * dist,
        vx: Math.cos(angle) * (30 + Math.random() * 60),
        vy: -70 - Math.random() * 80,
        size: 25 + Math.random() * 30,
        color: 'rgba(75, 85, 99, 0.5)', // grey smoke
        shape: 'smoke',
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() * 2 - 1) * 0.5,
        alpha: 0.7,
        gravity: -20, // float upwards slowly
        friction: 0.95,
        decay: 0.8 + Math.random() * 0.6,
      });
    }

    // Detonate all bottles in range (Chain Reaction!)
    bottlesRef.current.forEach((bottle) => {
      if (bottle.intact) {
        const dx = bottle.x - ex;
        const dy = bottle.y - ey;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance <= radius) {
          shatterBottle(bottle, true);
        }
      }
    });
  };

  // Create shatter glass shards
  const triggerGlassShatter = (bottle: Bottle) => {
    gameAudio.playShatter(bottle.hitSoundPitch);
    
    // Glass shards
    const shardCount = 14 + Math.round(Math.random() * 8);
    for (let i = 0; i < shardCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      // Throw shards upwards and outwards
      const forceScale = 150 + Math.random() * 250;
      particlesRef.current.push({
        id: Math.random().toString(36).substr(2, 9),
        x: bottle.x,
        y: bottle.y - bottle.height / 3,
        vx: Math.cos(angle) * forceScale,
        vy: Math.sin(angle) * forceScale - 100, // bias upwards
        size: 2 + Math.random() * 5,
        color: bottle.color,
        shape: 'shard',
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() * 15 - 7.5),
        alpha: 1,
        gravity: 450, // standard dropping gravity
        friction: 0.98,
        decay: 0.8 + Math.random() * 0.9,
      });
    }

    // Floating bubble pops for Helium bottle
    if (bottle.type === BottleType.HELIUM) {
      for (let i = 0; i < 10; i++) {
        particlesRef.current.push({
          id: Math.random().toString(36).substr(2, 9),
          x: bottle.x + (Math.random() * 20 - 10),
          y: bottle.y - (Math.random() * 40),
          vx: (Math.random() * 2 - 1) * 40,
          vy: -120 - Math.random() * 100,
          size: 4 + Math.random() * 6,
          color: '#d8b4fe', // light purple bubble
          shape: 'circle',
          rotation: 0,
          rotationSpeed: 0,
          alpha: 0.9,
          gravity: -100, // anti-gravity balloon float
          friction: 0.96,
          decay: 1.5,
        });
      }
    }
  };

  // Perform bottle shattering and score calculation
  const shatterBottle = (bottle: Bottle, chainExplosion = false) => {
    if (!bottle.intact) return;
    bottle.intact = false;
    
    // Fragment visuals
    triggerGlassShatter(bottle);

    // Calculate score modifier with combos
    const currentCombo = stateRef.current.combo + 1;
    setCombo(currentCombo);
    
    const basePts = bottle.scoreValue;
    const finalPts = basePts * (currentCombo >= 3 ? Math.min(Math.floor(currentCombo / 2), 5) : 1);
    
    // Add score popup
    let message = `+${finalPts}`;
    let popupColor = '#10b981'; // green
    if (currentCombo >= 3) {
      message += ` x${Math.min(Math.floor(currentCombo / 2), 5)} Combo!`;
      popupColor = '#f59e0b'; // golden combo color
    }
    
    if (bottle.type === BottleType.GOLDEN) {
      popupColor = '#f59e0b';
      message = `GOLDEN! ${message}`;
      // Grant extra bullet
      setBulletsLeft((prev) => Math.min(prev + 1, 6));
    }

    setScore((prev) => {
      const nextScore = prev + finalPts;
      // Trigger level complete if nextScore reaches targeted goal and NOT infinite survival
      if (stateRef.current.activeLevel.id !== 5 && nextScore >= stateRef.current.activeLevel.targetScore) {
        setTimeout(() => {
          onLevelComplete();
        }, 500);
      }
      return nextScore;
    });

    // Score popups
    popupsRef.current.push({
      id: Math.random().toString(36).substr(2, 9),
      text: message,
      x: bottle.x,
      y: bottle.y - 30,
      color: popupColor,
      fontSize: currentCombo >= 3 ? 18 : 15,
      alpha: 1,
      vy: -110,
    });

    // Handle explosive barrel trigger
    if (bottle.type === BottleType.TNT) {
      // Small delayed blast to allow neat audio sequencing
      setTimeout(() => {
        triggerExplosionAt(bottle.x, bottle.y);
      }, 50);
    }
  };

  // Update dynamic animation variables
  const updateGame = (dt: number) => {
    const state = stateRef.current;

    // 1. Decay Screen Shake
    if (state.screenShake > 0) {
      state.screenShake -= dt * 45;
      if (state.screenShake < 0) state.screenShake = 0;
    }

    // Decay muzzle flash time
    if (state.shootFlashTime > 0) {
      state.shootFlashTime -= dt;
      if (state.shootFlashTime < 0) state.shootFlashTime = 0;
    }

    // 2. Animate clouds in background
    state.cloudOffset1 += dt * 8;
    state.cloudOffset2 += dt * 5;
    if (state.cloudOffset1 > VIRTUAL_WIDTH + 150) state.cloudOffset1 = -150;
    if (state.cloudOffset2 > VIRTUAL_WIDTH + 150) state.cloudOffset2 = -150;

    // 3. Spawning Bottles
    state.spawnTimer += dt * 1000;
    if (state.spawnTimer >= state.activeLevel.spawnIntervalMs) {
      state.spawnTimer = 0;
      
      // Determine what type to spawn
      let type = BottleType.STANDARD;
      const rand = Math.random();
      
      const pTnt = state.activeLevel.tntProbability;
      const pSpeedy = state.activeLevel.speedyProbability;
      const pHelium = state.activeLevel.heliumProbability;
      
      if (rand < pTnt) {
        type = BottleType.TNT;
      } else if (rand < pTnt + pSpeedy) {
        type = BottleType.SPEEDY;
      } else if (rand < pTnt + pSpeedy + pHelium) {
        type = BottleType.HELIUM;
      } else if (rand < pTnt + pSpeedy + pHelium + 0.08) {
        // Shimmer Golden (rare key modifier)
        type = BottleType.GOLDEN;
      }

      if (state.activeLevel.thrownMode) {
        // Skeet launch
        bottlesRef.current.push(createBottle(0, 0, type, true));
      } else {
        // Standard shelf rows
        const shelves = [170, 320, 450];
        const randomShelfIdx = Math.floor(Math.random() * shelves.length);
        const spawnX = Math.random() > 0.5 ? -40 : VIRTUAL_WIDTH + 40;
        
        const newBottle = createBottle(spawnX, shelves[randomShelfIdx], type);
        // Force movement to crawl onto shelf
        newBottle.isMoving = true;
        newBottle.startX = VIRTUAL_WIDTH / 2; // general patrol center
        newBottle.vx = spawnX < 0 ? newBottle.speed : -newBottle.speed;
        
        bottlesRef.current.push(newBottle);
      }
    }

    // 4. Update Bottles positions & bounds
    bottlesRef.current = bottlesRef.current.filter((bottle) => {
      if (!bottle.intact) {
        // Let broken bottles fade away
        bottle.opacity -= dt * 4;
        return bottle.opacity > 0;
      }

      // Movement & Physics
      if (bottle.gravity) {
        // Applying arcing parabolic coordinates
        bottle.vx *= 1; // no air drag
        bottle.vy += 450 * dt; // Gravity pull downwards
        bottle.x += bottle.vx * dt;
        bottle.y += bottle.vy * dt;
        bottle.angle += bottle.rotationSpeed * dt;

        // Check if falls off bottom margin (Missed!)
        if (bottle.y > VIRTUAL_HEIGHT + 100) {
          if (bottle.type !== BottleType.TNT) {
            handlePenaltyMiss(bottle);
          }
          return false;
        }
      } else if (bottle.type === BottleType.HELIUM) {
        // Helium float up
        bottle.y -= bottle.speed * dt;
        // Floating sway
        bottle.x += Math.sin(timestamp() * 0.003 + bottle.floatOffset) * 1.5;
        
        if (bottle.y < -100) {
          handlePenaltyMiss(bottle);
          return false; // delete
        }
      } else if (bottle.isMoving) {
        // Slide left and right back and forth on linear preset
        if (state.activeLevel.horizontalMovement) {
          // Patrol range movement
          bottle.x += bottle.vx * dt;
          const distFromStart = bottle.x - bottle.startX;
          if (Math.abs(distFromStart) > bottle.patrolRange / 2) {
            bottle.vx = -bottle.vx; // turn back
            // Clamp
            bottle.x = bottle.startX + (Math.sign(distFromStart) * bottle.patrolRange / 2);
          }
        } else {
          // Scrolling on shelf simple
          bottle.x += bottle.vx * dt;
          if (bottle.x < -100 || bottle.x > VIRTUAL_WIDTH + 100) {
            return false; // quietly delete scrolling bottles off margin
          }
        }
      }

      return true;
    });

    // 5. Update Particles
    particlesRef.current = particlesRef.current.filter((p) => {
      p.vx *= p.friction;
      p.vy += p.gravity * dt;
      p.vy *= p.friction;
      
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      
      p.rotation += p.rotationSpeed * dt;
      p.alpha -= dt / p.decay;

      // Bounce on imaginary wooden shelves/ground
      if (p.shape === 'shard' || p.shape === 'shell_casing') {
        if (p.y > VIRTUAL_HEIGHT - 35) {
          p.y = VIRTUAL_HEIGHT - 35;
          p.vy = -p.vy * 0.45; // damp rebound
          p.vx *= 0.7; // slide friction
        }
      }

      return p.alpha > 0;
    });

    // 6. Update Bullet trails
    trailsRef.current = trailsRef.current.filter((trail) => {
      trail.alpha -= dt * 6.5; // very rapid fade
      return trail.alpha > 0;
    });

    // 7. Update Score popups
    popupsRef.current = popupsRef.current.filter((pop) => {
      pop.y += pop.vy * dt;
      pop.alpha -= dt * 1.4;
      return pop.alpha > 0;
    });
  };

  const updateBackgroundOnly = (dt: number) => {
    const state = stateRef.current;
    state.cloudOffset1 += dt * 4;
    state.cloudOffset2 += dt * 2.5;
    if (state.cloudOffset1 > VIRTUAL_WIDTH + 150) state.cloudOffset1 = -150;
    if (state.cloudOffset2 > VIRTUAL_WIDTH + 150) state.cloudOffset2 = -150;

    // Animate inactive particles
    particlesRef.current = particlesRef.current.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha -= dt / p.decay;
      return p.alpha > 0;
    });
  };

  // Penalty on missing a bottle
  const handlePenaltyMiss = (bottle: Bottle) => {
    const nextStrikes = stateRef.current.strikes + 1;
    setStrikes(nextStrikes);
    setCombo(0); // break streak list
    
    // Floating sad miss text
    popupsRef.current.push({
      id: Math.random().toString(36).substr(2, 9),
      text: 'MISS STRIKE! ❌',
      x: Math.max(50, Math.min(bottle.x, VIRTUAL_WIDTH - 150)),
      y: Math.max(100, Math.min(bottle.y, VIRTUAL_HEIGHT - 80)),
      color: '#ef4444',
      fontSize: 16,
      alpha: 1,
      vy: -80,
    });

    if (nextStrikes >= maxStrikes) {
      gameAudio.playGameOver();
      setTimeout(() => {
        onGameOver();
      }, 300);
    }
  };

  // Utility to get current timestamp
  const timestamp = () => {
    return stateRef.current.lastFrameTime;
  };

  // Perform Gun Click Fire
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || gameState !== GameState.PLAYING) return;

    const state = stateRef.current;
    
    // Out of bullets
    if (state.bulletsLeft <= 0) {
      gameAudio.playEmptyClick();
      // Visual text helper overlay
      popupsRef.current.push({
        id: Math.random().toString(36).substr(2, 9),
        text: 'RELOAD! [R]',
        x: state.mouseX,
        y: state.mouseY - 20,
        color: '#f59e0b',
        fontSize: 14,
        alpha: 1,
        vy: -90,
      });
      return;
    }

    // Is reloading, cannot shoot
    if (state.isReloading) {
      gameAudio.playEmptyClick();
      return;
    }

    // Fire!
    gameAudio.playShot();
    setBulletsLeft((prev) => prev - 1);
    
    // Muzzle Recoil animation state
    setPistolRecoil(15);
    setTimeout(() => setPistolRecoil(0), 110);

    // Dynamic bullet trail coords (from visual gun barrel bottom-center to pointer cursor)
    const barrelX = VIRTUAL_WIDTH / 2;
    const barrelY = VIRTUAL_HEIGHT - 10;
    
    trailsRef.current.push({
      startX: barrelX,
      startY: barrelY,
      endX: state.mouseX,
      endY: state.mouseY,
      alpha: 1.0,
      width: 4,
      color: 'rgba(254, 240, 138, 0.95)', // shiny fire glow line
    });

    // Spawn subtle rifle muzzle spark particles and smoking gun elements
    const barrelAng = Math.atan2(state.mouseY - barrelY, state.mouseX - barrelX);
    const flareCount = 6;
    for (let i = 0; i < flareCount; i++) {
      const spd = 120 + Math.random() * 200;
      const angleOffset = (Math.random() * 2 - 1) * 0.4;
      particlesRef.current.push({
        id: Math.random().toString(36).substr(2, 9),
        x: barrelX + Math.cos(barrelAng) * 60,
        y: barrelY + Math.sin(barrelAng) * 60,
        vx: Math.cos(barrelAng + angleOffset) * spd,
        vy: Math.sin(barrelAng + angleOffset) * spd - 50,
        size: 2 + Math.random() * 3,
        color: '#facc15',
        shape: 'tnt_spark',
        rotation: 0,
        rotationSpeed: 0,
        alpha: 1.0,
        gravity: 100,
        friction: 0.94,
        decay: 0.3 + Math.random() * 0.2,
      });
    }

    // Eject spinning shell brass casing to the bottom right!
    particlesRef.current.push({
      id: Math.random().toString(36).substr(2, 9),
      x: barrelX + 20,
      y: barrelY - 15,
      vx: 120 + Math.random() * 80, // throw rightward
      vy: -150 - Math.random() * 100, // launch upward
      size: 3,
      color: '#fbbf24', // golden brass
      shape: 'shell_casing',
      rotation: Math.random() * Math.PI,
      rotationSpeed: 10 + Math.random() * 15,
      alpha: 1.0,
      gravity: 500,
      friction: 0.99,
      decay: 2.2, // persists longer on floor
    });

    state.shootFlashTime = 0.06; // Screen glow flash duration
    addScreenShake(3.5); // Gun punch power feel

    // Raycast hit detection against target bottles
    let hitAnythingCount = 0;
    
    // Sort bottles by proximity/y value to hit overlays correctly (uppermost/foremost bottle first)
    const sortedBottles = [...bottlesRef.current].sort((a, b) => b.y - a.y);
    
    for (let i = 0; i < sortedBottles.length; i++) {
        const b = sortedBottles[i];
        if (!b.intact) continue;

        // Perform standard radial or bounding-box hit check
        // Make hit bounds a tiny bit generous on touch devices to ensure beautiful ergonomics
        const hPadding = 12;
        const vPadding = 8;
        
        const bLeft = b.x - b.width / 2 - hPadding;
        const bRight = b.x + b.width / 2 + hPadding;
        const bTop = b.y - b.height - vPadding;
        const bBottom = b.y + vPadding;

        if (
          state.mouseX >= bLeft &&
          state.mouseX <= bRight &&
          state.mouseY >= bTop &&
          state.mouseY <= bBottom
        ) {
          // Smashed target!
          shatterBottle(b);
          hitAnythingCount++;
          break; // Bullet hits only one bottle per ray (no unlimited rail piercing, standard revolver action)
        }
    }

    // Hit-streak calculations
    if (hitAnythingCount === 0) {
      // Wasted bullet, wipe combo stack
      setCombo(0);
    } else {
      // Ding chime sounds
      gameAudio.playComboChime(state.combo);
    }
  };

  // Track cursor position
  const handlePointerMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    
    // Normalize coordinates based on the real client size vs virtual resolution
    const scaleX = VIRTUAL_WIDTH / rect.width;
    const scaleY = VIRTUAL_HEIGHT / rect.height;

    stateRef.current.mouseX = (e.clientX - rect.left) * scaleX;
    stateRef.current.mouseY = (e.clientY - rect.top) * scaleY;
  };

  // Draw Game Graphics Screen
  const drawGame = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const state = stateRef.current;

    ctx.save();

    // Reset Canvas Transformations and apply Screen Shake if active
    ctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    if (state.screenShake > 0) {
      const shakeAmt = state.screenShake;
      const dx = (Math.random() - 0.5) * shakeAmt;
      const dy = (Math.random() - 0.5) * shakeAmt;
      ctx.translate(dx, dy);
    }

    // 1. Draw Vibrant Sky Gradient Atmosphere (Vibrant Theme)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
    skyGrad.addColorStop(0, '#38bdf8'); // sky-400
    skyGrad.addColorStop(0.6, '#7dd3fc'); // sky-300
    skyGrad.addColorStop(1, '#bae6fd'); // sky-200
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Faint sunbeams radiating from sun
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) {
      const angleOffset = (stateRef.current.cloudOffset2 * 0.01) + (i * Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(VIRTUAL_WIDTH - 120, 100);
      ctx.arc(VIRTUAL_WIDTH - 120, 100, 400, angleOffset, angleOffset + 0.3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2. Draw Sun high in top-right
    ctx.save();
    ctx.beginPath();
    const sunGrad = ctx.createRadialGradient(
      VIRTUAL_WIDTH - 120, 100, 5,
      VIRTUAL_WIDTH - 120, 100, 80
    );
    sunGrad.addColorStop(0, '#fef08a'); // soft bright yellow sun core
    sunGrad.addColorStop(0.3, '#facc15'); // vibrant orange-yellow body
    sunGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = sunGrad;
    ctx.arc(VIRTUAL_WIDTH - 120, 100, 80, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Draw Procedural drifting clouds (White, puffy)
    const drawCloud = (cx: number, cy: number, scale: number) => {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)'; // solid fluffy cyan-sky white cloud
      ctx.beginPath();
      ctx.arc(cx, cy, 30 * scale, 0, Math.PI * 2);
      ctx.arc(cx + 40 * scale, cy - 12 * scale, 40 * scale, 0, Math.PI * 2);
      ctx.arc(cx + 80 * scale, cy, 30 * scale, 0, Math.PI * 2);
      ctx.rect(cx, cy - 12 * scale, 80 * scale, 24 * scale);
      ctx.closePath();
      ctx.fill();
    };

    drawCloud(state.cloudOffset1 % (VIRTUAL_WIDTH + 200) - 100, 80, 1.3);
    drawCloud(state.cloudOffset2 % (VIRTUAL_WIDTH + 200) - 100, 130, 0.9);
    drawCloud((state.cloudOffset1 + 450) % (VIRTUAL_WIDTH + 200) - 100, 100, 1.1);

    // 4. Draw distant green hills layer (replaced maroon mountain with rolling green hills)
    ctx.fillStyle = '#059669'; // emerald-600 grass hills
    ctx.beginPath();
    ctx.moveTo(0, VIRTUAL_HEIGHT);
    ctx.quadraticCurveTo(150, VIRTUAL_HEIGHT - 120, 320, VIRTUAL_HEIGHT - 90);
    ctx.quadraticCurveTo(480, VIRTUAL_HEIGHT - 140, 640, VIRTUAL_HEIGHT - 80);
    ctx.quadraticCurveTo(820, VIRTUAL_HEIGHT - 130, 1000, VIRTUAL_HEIGHT - 90);
    ctx.lineTo(1000, VIRTUAL_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // 5. Draw Wooden Shelves for Standard Rows Mode (Levels 1, 2, 4) - styled with Amber Warm Woods
    if (!state.activeLevel.thrownMode) {
      const shelvesY = [170, 320, 450];
      
      shelvesY.forEach((sy, idx) => {
        // Draw wood shelf slab
        const shelfHeight = 12;
        
        ctx.fillStyle = '#7c2d12'; // amber-950/deep brown board border outline
        ctx.fillRect(80, sy, VIRTUAL_WIDTH - 160, shelfHeight);
        
        // Inner wooden texture highlights (warm amber-600 gold gradient)
        const rawGrad = ctx.createLinearGradient(0, sy + 2, 0, sy + shelfHeight - 2);
        rawGrad.addColorStop(0, '#d97706'); // warm amber-600 top
        rawGrad.addColorStop(1, '#92400e'); // warm amber-800 shadow bottom
        ctx.fillStyle = rawGrad;
        ctx.fillRect(84, sy + 2, VIRTUAL_WIDTH - 168, shelfHeight - 4);

        // Supporting bracket beams extending to hills background
        ctx.fillStyle = '#1c1917'; // warm dark slate stone supporting beams
        ctx.fillRect(160, sy + shelfHeight, 18, 50);
        ctx.fillRect(VIRTUAL_WIDTH - 178, sy + shelfHeight, 18, 50);
      });
    }

    // 6. Draw dynamic bottles
    bottlesRef.current.forEach((bot) => {
      ctx.save();
      
      // Floating/swaying positions mapping
      let px = bot.x;
      let py = bot.y;
      
      if (!bot.gravity && bot.intact && bot.type !== BottleType.TNT && bot.type !== BottleType.HELIUM) {
        py += Math.sin(timestamp() * 0.0035 + bot.floatOffset) * 4.5;
      }

      ctx.translate(px, py);
      ctx.rotate(bot.angle);
      ctx.globalAlpha = bot.opacity;

      // Draw Bottle silhouette
      if (bot.intact) {
        if (bot.type === BottleType.TNT) {
          // Draw TNT Crate (cube barrel shaped box with cross beams)
          // Outer box border
          ctx.fillStyle = '#7f1d1d'; // dark maroon
          ctx.fillRect(-bot.width/2, -bot.height, bot.width, bot.height);
          
          // Inner box planks
          ctx.fillStyle = '#b91c1c'; // fire red
          ctx.fillRect(-bot.width/2 + 2, -bot.height + 2, bot.width - 4, bot.height - 4);
          
          // Cross rope/steel bars
          ctx.strokeStyle = '#f59e0b'; // golden dynamic rope bounds
          ctx.lineWidth = 3;
          ctx.strokeRect(-bot.width/2 + 4, -bot.height + 4, bot.width - 8, bot.height - 8);
          
          ctx.beginPath();
          ctx.moveTo(-bot.width/2 + 4, -bot.height + 4);
          ctx.lineTo(bot.width/2 - 4, -4);
          ctx.stroke();

          // Black letters overlay: TNT
          ctx.fillStyle = '#111827';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('TNT', 0, -20);

          // Sparking dynamic Fuse strand!
          const fuseTime = timestamp() * 0.01;
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, -bot.height);
          ctx.quadraticCurveTo(
            Math.sin(fuseTime) * 10, -bot.height - 12,
            Math.sin(fuseTime * 1.5) * 4, -bot.height - 18
          );
          ctx.stroke();

          // Fuse tiny star flame particles
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(Math.sin(fuseTime * 1.5) * 4, -bot.height - 18, 3 + Math.sin(fuseTime * 3) * 1.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Classic Rounded Bottle!
          const w = bot.width;
          const h = bot.height;
          
          const neckW = 8;
          const neckH = 21;
          const capW = 10;
          const capH = 4;
          
          // Render cork stopper or glass threads at neck top
          ctx.fillStyle = '#d97706'; // brown cork wood
          ctx.fillRect(-capW/2, -h, capW, capH);

          // Render neck
          // Shadow bevels
          ctx.fillStyle = bot.color;
          ctx.fillRect(-neckW/2, -h + capH, neckW, neckH);

          // Render transition shoulder curve
          ctx.beginPath();
          ctx.moveTo(-neckW/2, -h + capH + neckH);
          ctx.lineTo(-w/2, -h + capH + neckH + 12);
          ctx.lineTo(-w/2, 0); // bottom left
          ctx.lineTo(w/2, 0); // bottom right
          ctx.lineTo(w/2, -h + capH + neckH + 12);
          ctx.lineTo(neckW/2, -h + capH + neckH);
          ctx.closePath();
          ctx.fillStyle = bot.color;
          ctx.fill();

          // Fluid volume fill indicators (light reflection inside bottle)
          // Subtly lighter shade overlays
          ctx.fillStyle = 'rgba(255, 255, 255, 0.17)';
          ctx.beginPath();
          ctx.moveTo(0, -h + capH + neckH + 12);
          ctx.lineTo(w/2 - 2, -h + capH + neckH + 14);
          ctx.lineTo(w/2 - 2, -2);
          ctx.lineTo(w/2 - 5, -2);
          ctx.lineTo(w/2 - 5, -h + capH + neckH + 15);
          ctx.closePath();
          ctx.fill();

          // Glossy specular highlight line (white gloss stripe) on left side
          ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.fillRect(-w/2 + 3, -h + capH + neckH + 14, 2.5, h - neckH - capH - 18);
          // Highlight dot on shoulders
          ctx.fillRect(-neckW/2 + 2, -h + capH + 3, 1.5, neckH - 5);

          // Liquid water wobble level inside
          ctx.fillStyle = 'rgba(0, 0, 0, 0.15)'; // darker liquid bottom half
          ctx.fillRect(-w/2 + 2, -24, w - 4, 22);

          // Simple golden glow ring surrounding Golden bottles
          if (bot.type === BottleType.GOLDEN) {
            ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(0, -h/2, w/2 + 10, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      }

      ctx.restore();
    });

    // 7. Draw Bullet trails (revolving neon laser flashes)
    trailsRef.current.forEach((trail) => {
      ctx.save();
      ctx.globalAlpha = trail.alpha;
      ctx.strokeStyle = trail.color;
      ctx.lineWidth = trail.width;
      ctx.lineCap = 'round';
      
      // Draw inner glow
      ctx.beginPath();
      ctx.moveTo(trail.startX, trail.startY);
      ctx.lineTo(trail.endX, trail.endY);
      ctx.stroke();
      
      // Draw super bright laser core line
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = trail.width / 2;
      ctx.beginPath();
      ctx.moveTo(trail.startX, trail.startY);
      ctx.lineTo(trail.endX, trail.endY);
      ctx.stroke();

      ctx.restore();
    });

    // 8. Draw dynamic physical fragments/particles
    particlesRef.current.forEach((p) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;

      if (p.shape === 'shard') {
        // Flat pointy shard polygon
        ctx.beginPath();
        ctx.moveTo(-p.size, -p.size);
        ctx.lineTo(p.size, -p.size * 0.4);
        ctx.lineTo(p.size * 0.4, p.size);
        ctx.closePath();
        ctx.fill();
        
        // Add glassy shine
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.beginPath();
        ctx.moveTo(-p.size, -p.size);
        ctx.lineTo(0, -p.size * 0.5);
        ctx.lineTo(-p.size * 0.5, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'tnt_spark') {
        // Cross explosive sparkle shape
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size, -1, p.size * 2, 2);
        ctx.fillRect(-1, -p.size, 2, p.size * 2);
      } else if (p.shape === 'smoke') {
        // Puffy cloud puffs
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'shell_casing') {
        // Golden bullet cylinder
        ctx.fillStyle = p.color;
        ctx.fillRect(-1.5, -4, 3, 8);
        ctx.fillStyle = '#92400e'; // dark copper end
        ctx.fillRect(-1.5, 3, 3, 1.5);
      } else {
        // Circle dust or generic bubble
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });

    // 9. Draw Vibrant Grass Turf Ground and Green Foothill Border
    const drawOchreGround = () => {
      ctx.fillStyle = '#047857'; // emerald-700 deep green edge
      ctx.fillRect(0, VIRTUAL_HEIGHT - 35, VIRTUAL_WIDTH, 40);

      const grassGrad = ctx.createLinearGradient(0, VIRTUAL_HEIGHT - 32, 0, VIRTUAL_HEIGHT);
      grassGrad.addColorStop(0, '#10b981'); // emerald-500 grass
      grassGrad.addColorStop(1, '#059669'); // emerald-600 shading
      ctx.fillStyle = grassGrad;
      ctx.fillRect(0, VIRTUAL_HEIGHT - 32, VIRTUAL_WIDTH, 35);
    };

    drawOchreGround();

    // 10. Draw Floating score popups text
    popupsRef.current.forEach((pop) => {
      ctx.save();
      ctx.globalAlpha = pop.alpha;
      ctx.fillStyle = pop.color;
      ctx.font = `bold ${pop.fontSize}px 'JetBrains Mono', sans-serif`;
      ctx.textAlign = 'center';
      
      // Draw background glow drop-shadow
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetX = 1;
      ctx.shadowOffsetY = 1.5;
      
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    });

    // 11. Draw interactive Revolver Pistol shooting from bottom center
    const drawPistol = () => {
      const pX = VIRTUAL_WIDTH / 2;
      const pY = VIRTUAL_HEIGHT - 10;
      
      // Angle pistol towards cursor coordinates
      const angle = Math.atan2(state.mouseY - pY, state.mouseX - pX);
      
      ctx.save();
      ctx.translate(pX, pY);
      ctx.rotate(angle);
      
      // Recoil pushing pistol back
      ctx.translate(-pistolRecoil, 0);

      // Gun core body outline
      ctx.fillStyle = '#111827'; // heavy metal dark dark grey

      // Grip/Handle (slanted downwards back)
      ctx.beginPath();
      ctx.moveTo(-15, 5);
      ctx.lineTo(-30, 30);
      ctx.lineTo(-18, 35);
      ctx.lineTo(-4, 10);
      ctx.closePath();
      ctx.fill();
      
      // Grip redwood plates inlay
      ctx.fillStyle = '#7c2d12'; // beautiful redwood plates
      ctx.beginPath();
      ctx.moveTo(-17, 8);
      ctx.lineTo(-27, 28);
      ctx.lineTo(-20, 31);
      ctx.lineTo(-10, 11);
      ctx.closePath();
      ctx.fill();

      // Gun Revolver Core Frame
      ctx.fillStyle = '#374151'; // steel grey
      // Draw trigger guard
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(-8, 8, 8, 0, Math.PI * 2);
      ctx.stroke();

      // Trigger hammer latch
      ctx.fillStyle = '#9ca3af';
      ctx.fillRect(-22, -3, 6, 4);

      // Cyber Blaster Cylinder (the cylinder chamber)
      ctx.fillStyle = '#111827';
      ctx.fillRect(-17, -12, 19, 18);
      // Chamber grooves mapping
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-15, -9, 15, 3);
      ctx.fillRect(-15, 0, 15, 3);

      // Gun Barrel (elongated rectangle pointing forward)
      ctx.fillStyle = '#4b5563'; // gun metal grey
      ctx.fillRect(2, -8, 62, 11);
      
      // Sight blade tip
      ctx.fillStyle = '#111827';
      ctx.fillRect(52, -11, 4, 3);

      // Chrome linear highlights reflecting sky
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(4, -8, 55, 2.5);

      ctx.restore();
    };

    drawPistol();

    // 12. Draw dynamic muzzle shoot flash glow overlay if screen was fired recently
    if (state.shootFlashTime > 0) {
      // Draw massive warm orange glow radiating from muzzle
      ctx.save();
      const barrelX = VIRTUAL_WIDTH / 2;
      const barrelY = VIRTUAL_HEIGHT - 10;
      const barrelAng = Math.atan2(state.mouseY - barrelY, state.mouseX - barrelX);
      const muzzleX = barrelX + Math.cos(barrelAng) * 60;
      const muzzleY = barrelY + Math.sin(barrelAng) * 60;

      const flashGrad = ctx.createRadialGradient(
        muzzleX, muzzleY, 1,
        muzzleX, muzzleY, 95
      );
      flashGrad.addColorStop(0, 'rgba(254, 240, 138, 0.8)'); // hot core
      flashGrad.addColorStop(0.3, 'rgba(249, 115, 22, 0.55)'); // orange flash
      flashGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      
      ctx.fillStyle = flashGrad;
      ctx.beginPath();
      ctx.arc(muzzleX, muzzleY, 95, 0, Math.PI * 2);
      ctx.fill();

      // Flat red screen flash vignette
      ctx.fillStyle = `rgba(239, 68, 68, ${state.shootFlashTime * 3})`;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
      ctx.restore();
    }

    // 13. Draw Custom Target Reticle/Crosshair
    const drawCrosshairs = () => {
      const mx = state.mouseX;
      const my = state.mouseY;

      // Ensure crosshairs are drawn only if pointer is within Canvas bounds
      if (mx < 0 || mx > VIRTUAL_WIDTH || my < 0 || my > VIRTUAL_HEIGHT) return;

      ctx.save();
      ctx.translate(mx, my);

      // Check if hover over active target bottle to trigger cool pulsing reticle change
      let isLookingAtBottle = false;
      for (const bot of bottlesRef.current) {
        if (!bot.intact) continue;
        const hPadding = 12;
        const vPadding = 8;
        if (
          mx >= bot.x - bot.width / 2 - hPadding &&
          mx <= bot.x + bot.width / 2 + hPadding &&
          my >= bot.y - bot.height - vPadding &&
          my <= bot.y + vPadding
        ) {
          isLookingAtBottle = true;
          break;
        }
      }

      // Pulse scaling
      const pulse = 1 + Math.sin(timestamp() * 0.012) * 0.06;
      const radius = (isLookingAtBottle ? 20 : 16) * pulse;
      const color = isLookingAtBottle ? '#ef4444' : '#67e8f9'; // neon bright blue vs red aimlock

      ctx.strokeStyle = color;
      ctx.lineWidth = isLookingAtBottle ? 2.5 : 1.8;

      // 1. Central focal dot
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // 2. Outer cross circle
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      // 3. Four aiming indicator segments lines
      ctx.beginPath();
      // top
      ctx.moveTo(0, -radius - 4); ctx.lineTo(0, -radius + 4);
      // bottom
      ctx.moveTo(0, radius - 4); ctx.lineTo(0, radius + 4);
      // left
      ctx.moveTo(-radius - 4, 0); ctx.lineTo(-radius + 4, 0);
      // right
      ctx.moveTo(radius - 4, 0); ctx.lineTo(radius + 4, 0);
      ctx.stroke();

      // Crosshairs warning lock brackets
      if (isLookingAtBottle) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        // Top-Left corner bracket
        ctx.moveTo(-radius - 10, -radius);
        ctx.lineTo(-radius - 10, -radius - 10);
        ctx.lineTo(-radius, -radius - 10);
        
        // Top-Right corner bracket
        ctx.moveTo(radius + 10, -radius);
        ctx.lineTo(radius + 10, -radius - 10);
        ctx.lineTo(radius, -radius - 10);

        // Bottom-Left corner bracket
        ctx.moveTo(-radius - 10, radius);
        ctx.lineTo(-radius - 10, radius + 10);
        ctx.lineTo(-radius, radius + 10);

        // Bottom-Right corner bracket
        ctx.moveTo(radius + 10, radius);
        ctx.lineTo(radius + 10, radius + 10);
        ctx.lineTo(radius, radius + 10);
        ctx.stroke();
      }

      ctx.restore();
    };

    drawCrosshairs();

    ctx.restore();
  };

  return (
    <div 
      ref={containerRef} 
      className="relative w-full aspect-[5/3] bg-neutral-950 rounded-2xl overflow-hidden shadow-2xl border-4 border-amber-950/40 select-none cursor-none"
      id="game-canvas-outer"
    >
      <canvas
        ref={canvasRef}
        onMouseMove={handlePointerMove}
        onClick={handleCanvasClick}
        onMouseDown={() => { stateRef.current.isPointerDown = true; }}
        onMouseUp={() => { stateRef.current.isPointerDown = false; }}
        className="w-full h-full block"
        id="bottle-shooter-canvas"
      />
    </div>
  );
}
