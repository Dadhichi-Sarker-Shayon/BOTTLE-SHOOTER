/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Target, Trophy, Play, HelpCircle, RefreshCw, 
  ArrowRight, Award, ShieldAlert, Sparkles, Volume2, VolumeX 
} from 'lucide-react';

import { GameState, LevelConfig } from './types';
import { LEVEL_PRESETS } from './utils/levels';
import { gameAudio } from './utils/audio';

import GameCanvas from './components/GameCanvas';
import GameUI from './components/GameUI';
import InstructionModal from './components/InstructionModal';
import Leaderboard from './components/Leaderboard';

const BUCKET_MAX_BULLETS = 6;
const MAX_STRIKES_ALLOWED = 5;

export default function App() {
  // Game states
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [activeLevelIdx, setActiveLevelIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [bulletsLeft, setBulletsLeft] = useState(BUCKET_MAX_BULLETS);
  const [isReloading, setIsReloading] = useState(false);
  const [strikes, setStrikes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(40);
  const [isMuted, setIsMuted] = useState(gameAudio.getMuted());
  const [showInstructions, setShowInstructions] = useState(false);

  // References for tracking state inside loops
  const timerIntervalRef = useRef<number | null>(null);

  const activeLevel = LEVEL_PRESETS[activeLevelIdx];

  // Load high scores & settings on mount
  useEffect(() => {
    try {
      const savedHighScore = localStorage.getItem('bottle_shooter_personal_best');
      if (savedHighScore) {
        setHighScore(parseInt(savedHighScore, 10));
      }
    } catch (_) {}
  }, []);

  // Sync max combo achieved in this run
  useEffect(() => {
    if (combo > maxCombo) {
      setMaxCombo(combo);
    }
  }, [combo, maxCombo]);

  // Sync master high score
  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      try {
        localStorage.setItem('bottle_shooter_personal_best', score.toString());
      } catch (_) {}
    }
  }, [score, highScore]);

  // Clock countdown timer interval
  useEffect(() => {
    if (gameState === GameState.PLAYING && activeLevel.id !== 5) {
      // Clear any prior interval
      if (timerIntervalRef.current) window.clearInterval(timerIntervalRef.current);

      timerIntervalRef.current = window.setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            // Time Out! Check if objective is reached
            window.clearInterval(timerIntervalRef.current!);
            
            // Check winning conditions
            if (score >= activeLevel.targetScore) {
              handleLevelComplete();
            } else {
              handleGameOver();
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000) as unknown as number;
    } else {
      if (timerIntervalRef.current) {
        window.clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }

    return () => {
      if (timerIntervalRef.current) {
        window.clearInterval(timerIntervalRef.current);
      }
    };
  }, [gameState, activeLevelIdx, score]);

  // Keyboard shortcut listener for reloading and pausing
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      
      if (key === 'r') {
        triggerReload();
      } else if (key === 'p' || e.key === 'Escape') {
        togglePause();
      } else if (key === ' ' && gameState === GameState.MENU) {
        // Space start
        startLevel(0);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [gameState, bulletsLeft, isReloading]);

  // Start a specific level
  const startLevel = (idx: number) => {
    setIsReloading(false);
    setBulletsLeft(BUCKET_MAX_BULLETS);
    setStrikes(0);
    setCombo(0);
    
    // Non-cumulative scores reset if entering training
    if (idx === 0) {
      setScore(0);
      setMaxCombo(0);
    }
    
    setActiveLevelIdx(idx);
    setTimeLeft(LEVEL_PRESETS[idx].maxTimeSeconds);
    setGameState(GameState.PLAYING);

    // Context unlock noise
    gameAudio.playReload();
  };

  // Perform reloading cycles
  const triggerReload = () => {
    if (isReloading || bulletsLeft === BUCKET_MAX_BULLETS || gameState !== GameState.PLAYING) return;
    
    setIsReloading(true);
    gameAudio.playReload();

    setTimeout(() => {
      setBulletsLeft(BUCKET_MAX_BULLETS);
      setIsReloading(false);
    }, 600); // 600ms load duration
  };

  // Level Win sequences
  const handleLevelComplete = () => {
    setGameState(GameState.LEVEL_COMPLETE);
    gameAudio.playLevelComplete();
  };

  // Loss sequences
  const handleGameOver = () => {
    setGameState(GameState.GAMEOVER);
  };

  // Toggle Pause mode
  const togglePause = () => {
    if (gameState === GameState.PLAYING) {
      setGameState(GameState.PAUSED);
    } else if (gameState === GameState.PAUSED) {
      setGameState(GameState.PLAYING);
    }
  };

  // Audio Toggle Muted
  const toggleMuted = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    gameAudio.setMuted(nextMute);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-300 via-sky-100 to-sky-200 text-slate-900 flex flex-col font-sans relative overflow-x-hidden select-none" id="app-root-shell">
      {/* Light ray cloud overlays for depth */}
      <div className="absolute inset-0 bg-white/10 pointer-events-none" />

      {/* Main Container */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-8 flex flex-col justify-center items-center relative z-10" id="main-content-body">
        {/* Header Branding Panel */}
        <header className="mb-6 flex items-center justify-between w-full max-w-4xl bg-white/40 backdrop-blur-md px-6 py-4 rounded-3xl border-4 border-sky-450/40 shadow-sm" id="menu-branding">
          <div className="flex items-center gap-3">
            <div className="relative w-11 h-11 bg-rose-500 rounded-2xl border-4 border-rose-700 shadow-[0_4px_0_0_rgba(190,18,60,1)] flex items-center justify-center">
              <Target className="w-5 h-5 text-white animate-pulse" />
              <div className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-yellow-300 rounded-full border-2 border-amber-600 animate-ping" />
            </div>
            <div>
              <h1 className="text-2xl font-black font-display tracking-tight text-slate-900 flex items-center gap-1.5 uppercase leading-none">
                Bottle <span className="text-rose-600 drop-shadow">Shooter</span>
              </h1>
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-600 font-bold bg-white/60 px-2 py-0.5 rounded-full mt-1 inline-block">Vibrant Theme • Web Arcade</span>
            </div>
          </div>

          {/* Quick Sound settings bar in header */}
          <div className="flex items-center gap-2">
            <button
              onClick={toggleMuted}
              className="px-4 py-2 bg-white rounded-xl flex items-center justify-center border-4 border-slate-200 shadow-[0_3px_0_0_rgba(226,232,240,1)] active:translate-y-0.5 active:shadow-none hover:scale-105 transition-all cursor-pointer text-xs font-bold font-sans text-slate-700"
              id="top-mute-btn"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-500 mr-1.5" /> : <Volume2 className="w-4 h-4 text-sky-500 mr-1.5" />}
              <span>{isMuted ? 'Muted' : 'Sound On'}</span>
            </button>
          </div>
        </header>

        {/* Dynamic Game Workspace Frame */}
        <section className="relative w-full max-w-4xl bg-white/30 backdrop-blur-lg rounded-3xl border-8 border-sky-600/20 shadow-2xl overflow-hidden p-3 sm:p-5 flex flex-col items-center justify-center min-h-[485px]" id="game-workspace">
          
          <AnimatePresence mode="wait">
            
            {/* 1. MAIN MENU SCREEN */}
            {gameState === GameState.MENU && (
              <motion.div
                key="menu-screen"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3 }}
                className="w-full flex flex-col md:flex-row gap-6 p-4 items-stretch justify-center"
                id="main-menu"
              >
                {/* Left Side: Game Launcher & Level selection */}
                <div className="flex-1 flex flex-col justify-between gap-5" id="menu-launch-panel">
                  <div className="space-y-3">
                    <div className="inline-flex items-center gap-1 bg-amber-400 text-amber-950 border-2 border-amber-600 px-3 py-1 rounded-full text-xs font-mono font-bold animate-bounce shadow">
                      <Sparkles className="w-3.5 h-3.5 text-amber-950 fill-amber-950" />
                      <span>Ready, Aim, Fire!</span>
                    </div>
                    <h2 className="text-3.5xl font-black font-display tracking-tight text-slate-900 leading-tight">
                      Shatter All Bottles!
                    </h2>
                    <p className="text-sm text-slate-700 leading-relaxed max-w-md">
                      Test your light-speed reflexes and trajectory controls. Shatter multiple color-coded target bottles with moving platform shelves and high-velocity skeet launchers.
                    </p>
                  </div>

                  {/* Level select menu item listings */}
                  <div className="space-y-2">
                    <span className="text-[10px] uppercase font-mono tracking-widest text-slate-600 font-extrabold block">Select Target Area Lane:</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5" id="levels-grid">
                      {LEVEL_PRESETS.map((level, i) => {
                        const isSurvival = level.id === 5;
                        return (
                          <button
                            key={level.id}
                            onClick={() => startLevel(i)}
                            className={`group p-3.5 rounded-2xl border-4 text-left transition-all active:scale-[0.98] active:translate-y-1 active:shadow-none cursor-pointer flex flex-col justify-between h-[100px] ${
                              isSurvival 
                                ? 'bg-amber-100 hover:bg-amber-50 border-amber-500 shadow-[0_4px_0_0_rgba(217,119,6,1)]' 
                                : 'bg-white hover:bg-slate-50 border-sky-400 shadow-[0_4px_0_0_rgba(56,189,248,1)]'
                            }`}
                            id={`level-card-${level.id}`}
                          >
                            <div>
                              <div className="flex justify-between items-center">
                                <span className="text-[10px] font-black font-sans bg-slate-900 text-white px-2 py-0.5 rounded-full uppercase">Lane 0{level.id}</span>
                                {isSurvival && (
                                  <span className="text-[8px] bg-rose-500 font-mono font-bold uppercase tracking-wider text-white px-2 py-0.5 rounded-full animate-pulse">
                                    Infinite
                                  </span>
                                )}
                              </div>
                              <h3 className="font-extrabold text-sm text-slate-900 mt-1 leading-tight">{level.name}</h3>
                            </div>
                            <span className="text-[10px] font-semibold text-slate-600 leading-tight block truncate w-full mt-1">
                              {isSurvival ? 'High Score Survival challenge' : `Goal: ${level.targetScore} Pts`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Action launcher footer */}
                  <div className="flex gap-3 mt-2">
                    <button
                      onClick={() => startLevel(0)}
                      className="flex-1 py-3 px-4 bg-amber-400 hover:bg-amber-300 text-amber-950 font-black rounded-2xl border-4 border-amber-650 shadow-[0_5px_0_0_rgba(180,83,9,1)] active:translate-y-1 active:shadow-none transition-all cursor-pointer flex items-center justify-center gap-2"
                      id="menu-quickstart-btn"
                    >
                      <Play className="w-4 h-4 fill-amber-950 text-amber-950" />
                      <span>Launch Lane Training</span>
                    </button>
                    <button
                      onClick={() => setShowInstructions(true)}
                      className="py-3 px-4 bg-sky-500 hover:bg-sky-400 text-white font-black rounded-2xl border-4 border-sky-750 shadow-[0_5px_0_0_rgba(3,105,161,1)] active:translate-y-1 active:shadow-none transition-all cursor-pointer flex items-center justify-center gap-2"
                      id="menu-info-btn"
                    >
                      <HelpCircle className="w-4 h-4" />
                      <span>Learn Rules</span>
                    </button>
                  </div>
                </div>

                {/* Right Side: Standings & Personal Bests */}
                <div className="w-full md:w-80 flex flex-col justify-between" id="menu-leaderboard-sidebar">
                  <Leaderboard score={0} levelReached={1} maxCombo={0} justEnded={false} />
                </div>
              </motion.div>
            )}

            {/* 2. PLAYING CANVAS ARENA SCREEN */}
            {(gameState === GameState.PLAYING || gameState === GameState.PAUSED) && (
              <motion.div
                key="playing-arena"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="w-full relative"
                id="playing-viewport-shell"
              >
                {/* Embedded HTML5 Live Canvas */}
                <GameCanvas
                  gameState={gameState}
                  activeLevel={activeLevel}
                  bulletsLeft={bulletsLeft}
                  setBulletsLeft={setBulletsLeft}
                  score={score}
                  setScore={setScore}
                  strikes={strikes}
                  setStrikes={setStrikes}
                  maxStrikes={MAX_STRIKES_ALLOWED}
                  combo={combo}
                  setCombo={setCombo}
                  maxCombo={maxCombo}
                  setMaxCombo={setMaxCombo}
                  onReloadStart={triggerReload}
                  isReloading={isReloading}
                  onGameOver={handleGameOver}
                  onLevelComplete={handleLevelComplete}
                />

                {/* Blended Overlaid Custom UI HeadsUpDisplay */}
                <GameUI
                  score={score}
                  highScore={highScore}
                  bulletsLeft={bulletsLeft}
                  isReloading={isReloading}
                  onReloadTrigger={triggerReload}
                  strikes={strikes}
                  maxStrikes={MAX_STRIKES_ALLOWED}
                  combo={combo}
                  maxCombo={maxCombo}
                  timeLeft={timeLeft}
                  activeLevel={activeLevel}
                  isMuted={isMuted}
                  onMuteToggle={toggleMuted}
                  onPauseToggle={togglePause}
                  isPaused={gameState === GameState.PAUSED}
                />

                {/* Translucent Dim Pause Screen HUD */}
                {gameState === GameState.PAUSED && (
                  <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center gap-4 z-40" id="paused-overlay">
                    <div className="bg-amber-950 p-2.5 rounded-full border border-amber-400/30 animate-pulse">
                      <Target className="w-7 h-7 text-amber-500" />
                    </div>
                    <div className="text-center space-y-1">
                      <h3 className="text-2xl font-black font-display uppercase text-white tracking-tight">Range Stand-Down</h3>
                      <p className="text-xs font-mono text-neutral-400">Press <kbd className="bg-neutral-800 text-neutral-100 px-1 py-0.5 rounded border border-neutral-600">P</kbd> or Escape to release lock</p>
                    </div>
                    <div className="flex gap-3 mt-2">
                      <button
                        onClick={togglePause}
                        className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-sm tracking-wide cursor-pointer transition-all hover:scale-105 active:scale-95"
                        id="pause-resume-btn"
                      >
                        Unpause Gallery
                      </button>
                      <button
                        onClick={() => setGameState(GameState.MENU)}
                        className="px-5 py-2 rounded-xl bg-neutral-950 border border-neutral-800 hover:border-neutral-700 text-neutral-300 font-bold text-sm cursor-pointer transition-all"
                        id="pause-quit-btn"
                      >
                        Abandon Match
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* 3. INTERMISSION LEVEL COMPLETE SCREEN (Vibrant Palette Theme) */}
            {gameState === GameState.LEVEL_COMPLETE && (
              <motion.div
                key="complete-screen"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-md p-6 bg-white border-4 border-emerald-500 rounded-3xl shadow-[0_8px_0_0_rgba(5,150,105,1)] flex flex-col items-center gap-6 text-center text-slate-900"
                id="complete-panel"
              >
                <div className="w-16 h-16 bg-emerald-100 rounded-2xl border-4 border-emerald-500 flex items-center justify-center shadow-md animate-bounce">
                  <Award className="w-10 h-10 text-emerald-600" />
                </div>

                <div className="space-y-1">
                  <span className="text-xs uppercase font-mono tracking-widest text-emerald-600 font-black bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">Training Complete!</span>
                  <h2 className="text-3xl font-black font-display tracking-tight text-slate-900 leading-tight">
                    {activeLevel.name} Cleared!
                  </h2>
                </div>

                {/* Level review analytics badges */}
                <div className="grid grid-cols-2 gap-3 w-full bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 font-mono text-slate-800">
                  <div className="text-left bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm">
                    <span className="text-[10px] text-slate-500 uppercase block font-sans font-bold">Score Locked</span>
                    <span className="text-xl font-black text-rose-500">{score}</span>
                  </div>
                  <div className="text-left bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm">
                    <span className="text-[10px] text-slate-500 uppercase block font-sans font-bold">Max Combo</span>
                    <span className="text-xl font-black text-sky-500">{maxCombo}x</span>
                  </div>
                </div>

                {/* Next mission path */}
                <div className="w-full space-y-3">
                  {activeLevelIdx < LEVEL_PRESETS.length - 1 ? (
                    <button
                      onClick={() => startLevel(activeLevelIdx + 1)}
                      className="w-full py-3.5 px-5 bg-amber-400 hover:bg-amber-300 text-amber-950 font-black rounded-2xl border-4 border-amber-600 shadow-[0_5px_0_0_rgba(180,83,9,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer text-sm"
                      id="complete-next-btn"
                    >
                      <span>Unlock Next Lane: {LEVEL_PRESETS[activeLevelIdx + 1].name}</span>
                      <ArrowRight className="w-4 h-4 text-amber-950" />
                    </button>
                  ) : (
                    <button
                      onClick={() => setGameState(GameState.MENU)}
                      className="w-full py-3.5 px-5 bg-amber-400 hover:bg-amber-300 text-amber-950 font-black rounded-2xl border-4 border-amber-600 shadow-[0_5px_0_0_rgba(180,83,9,1)] active:translate-y-1 active:shadow-none transition-all cursor-pointer text-sm"
                      id="complete-finish-btn"
                    >
                      Return to Main Menu
                    </button>
                  )}
                  
                  <button
                    onClick={() => startLevel(activeLevelIdx)}
                    className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-700 font-bold rounded-xl border-2 border-slate-200 shadow-sm cursor-pointer text-xs"
                    id="complete-replay-btn"
                  >
                    Reshoot This Range Lane
                  </button>
                </div>
              </motion.div>
            )}

            {/* 4. GAME OVER SCREEN (Vibrant Palette Theme) */}
            {gameState === GameState.GAMEOVER && (
              <motion.div
                key="over-screen"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full flex flex-col md:flex-row gap-6 p-4 items-stretch justify-center text-slate-900"
                id="game-over-panel"
              >
                {/* Left Side: Performance reports */}
                <div className="flex-1 bg-white border-4 border-rose-500 shadow-[0_8px_0_0_rgba(225,29,72,1)] rounded-3xl p-6 flex flex-col justify-between gap-5 text-center md:text-left" id="game-over-report">
                  <div className="space-y-3 flex flex-col items-center md:items-start text-slate-800">
                    <div className="w-14 h-14 bg-rose-100 rounded-2xl border-4 border-rose-500 flex items-center justify-center text-rose-600 shadow-sm">
                      <ShieldAlert className="w-8 h-8" />
                    </div>
                    <div>
                      <span className="text-xs uppercase font-mono tracking-widest text-rose-600 font-bold block bg-rose-50 px-2 py-0.5 rounded-full border border-rose-100 w-max mx-auto md:mx-0">Ammo Depleted or Time Expired</span>
                      <h2 className="text-3xl font-black font-display tracking-tight text-slate-900 leading-tight mt-1.5">
                        Range Stand-Down
                      </h2>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed max-w-sm">
                      Bullets missed too many bottle targets or targets exited the horizon boundaries. Practice your leading crosshair drift to stay sharp!
                    </p>
                  </div>

                  {/* High score report */}
                  <div className="grid grid-cols-2 gap-3 w-full bg-slate-50 p-4 rounded-2xl border border-slate-100 font-mono text-left">
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 block uppercase font-sans font-bold">Final Score</span>
                      <span className="text-xl font-black text-rose-500">{score}</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 block uppercase font-sans font-bold">Max Combo</span>
                      <span className="text-xl font-black text-sky-500">{maxCombo}x</span>
                    </div>
                  </div>

                  {/* Action triggers */}
                  <div className="flex gap-3">
                    <button
                      onClick={() => startLevel(activeLevelIdx)}
                      className="flex-1 py-3 px-4 bg-amber-400 hover:bg-amber-300 text-amber-950 font-black rounded-2xl border-4 border-amber-650 shadow-[0_5px_0_0_rgba(180,83,9,1)] active:translate-y-1 active:shadow-none transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      id="over-restart-btn"
                    >
                      <RefreshCw className="w-4 h-4 text-amber-950" />
                      <span>Reshoot Lane</span>
                    </button>
                    <button
                      onClick={() => setGameState(GameState.MENU)}
                      className="py-3 px-5 bg-white hover:bg-slate-50 text-slate-700 font-bold rounded-2xl border-4 border-slate-200 shadow-[0_4px_0_0_rgba(226,232,240,1)] active:translate-y-1 active:shadow-none transition-all cursor-pointer text-sm"
                      id="over-home-btn"
                    >
                      Home Menu
                    </button>
                  </div>
                </div>

                {/* Right Side: Leaderboard registration initials */}
                <div className="w-full md:w-80" id="game-over-stats-sidebar">
                  <Leaderboard score={score} levelReached={activeLevel.id} maxCombo={maxCombo} justEnded={true} />
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </section>

        {/* Footer info tag credits */}
        <footer className="mt-4 text-center text-[10px] font-mono text-neutral-500/80" id="app-credits">
          <span>Bottle Shooter • Crafted in Cloud Sandbox • Press [P] to Pause • Press [R] to reload cylinder • Built with React 19 & Tailwind 4</span>
        </footer>
      </main>

      {/* Pop-up Instructions modal rules */}
      <InstructionModal 
        isOpen={showInstructions} 
        onClose={() => setShowInstructions(false)} 
      />
    </div>
  );
}
