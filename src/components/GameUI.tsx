/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Target, RefreshCw, Trophy, Volume2, VolumeX, Pause, Play, AlertCircle, Sparkles } from 'lucide-react';
import { LevelConfig } from '../types';

interface GameUIProps {
  score: number;
  highScore: number;
  bulletsLeft: number;
  isReloading: boolean;
  onReloadTrigger: () => void;
  strikes: number;
  maxStrikes: number;
  combo: number;
  maxCombo: number;
  timeLeft: number;
  activeLevel: LevelConfig;
  isMuted: boolean;
  onMuteToggle: () => void;
  onPauseToggle: () => void;
  isPaused: boolean;
}

export default function GameUI({
  score,
  highScore,
  bulletsLeft,
  isReloading,
  onReloadTrigger,
  strikes,
  maxStrikes,
  combo,
  maxCombo,
  timeLeft,
  activeLevel,
  isMuted,
  onMuteToggle,
  onPauseToggle,
  isPaused,
}: GameUIProps) {
  // Simple ratios for objective status bars
  const percentageToGoal = activeLevel.id === 5 
    ? Math.min((score / 5000) * 100, 100) // infinite level caps bar at 5000 index visually
    : Math.min((score / activeLevel.targetScore) * 100, 100);

  const timePercent = Math.max((timeLeft / activeLevel.maxTimeSeconds) * 100, 0);

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4" id="game-hud-container">
      {/* Top Bar HUD (Vibrant Glass Panel) */}
      <div className="flex flex-col sm:flex-row justify-between items-center w-full gap-3 bg-white/20 backdrop-blur-md border-b-4 border-white/30 rounded-2xl p-3 sm:px-6 sm:py-4 pointer-events-auto shadow-lg z-10" id="hud-top-bar">
        {/* Left Side: Score & Stage badges */}
        <div className="flex items-center flex-wrap gap-3 sm:gap-4 justify-center">
          <div className="bg-rose-500 text-white px-5 py-1.5 rounded-full border-4 border-rose-700 shadow-[0_5px_0_0_rgba(190,18,60,1)] font-black text-xl uppercase tracking-wider flex items-center gap-1.5" id="hud-score-widget">
            <span>Score:</span>
            <span className="font-mono text-yellow-300 drop-shadow">{score}</span>
          </div>

          <div className="bg-amber-400 text-amber-950 px-5 py-1.5 rounded-full border-4 border-amber-600 shadow-[0_5px_0_0_rgba(180,83,9,1)] font-black text-xl uppercase tracking-wider" id="hud-stage-widget">
            Stage 0{activeLevel.id}
          </div>

          <div className="bg-sky-500 text-white px-4 py-1.5 rounded-full border-4 border-sky-700 shadow-[0_4px_0_0_rgba(3,105,161,1)] font-black text-xs uppercase tracking-wider flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-yellow-200 fill-yellow-200" />
            <span>Best: <span className="font-mono">{highScore}</span></span>
          </div>
        </div>

        {/* Center: Live timer display */}
        {activeLevel.id !== 5 && (
          <div className="flex items-center gap-2 text-white font-black text-2xl sm:text-3xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] bg-slate-900/40 px-4 py-1 rounded-full border border-white/20" id="hud-timer-widget">
            <span className="opacity-85 text-xs sm:text-sm font-sans tracking-widest mr-1">TIME:</span>
            <span className={`${timeLeft <= 8 ? 'text-red-400 animate-pulse' : 'text-yellow-300'}`}>
              0:{timeLeft < 10 ? `0${timeLeft}` : timeLeft}
            </span>
          </div>
        )}

        {/* Right Side: Pause & Control Buttons (Chunky white keys matching theme) */}
        <div className="flex items-center gap-3">
          {/* Strikes Tracker */}
          <div className="bg-white/90 px-3 py-1.5 rounded-full flex items-center gap-1.5 border-4 border-slate-200 shadow-[0_3px_0_0_rgba(226,232,240,1)]" id="hud-strikes-widget">
            <span className="text-[10px] text-slate-600 font-extrabold uppercase font-mono tracking-wider">Miss:</span>
            <div className="flex gap-1">
              {Array.from({ length: maxStrikes }).map((_, idx) => (
                <div 
                  key={idx}
                  className={`w-3.5 h-3.5 rounded-full flex items-center justify-center transition-all ${
                    idx < strikes 
                      ? 'bg-rose-500 scale-110 shadow-sm' 
                      : 'bg-slate-300'
                  }`}
                >
                  {idx < strikes && <span className="text-[8px] text-white">X</span>}
                </div>
              ))}
            </div>
          </div>

          {/* Interactive control buttons */}
          <div className="flex gap-2">
            <button
              onClick={onMuteToggle}
              className="w-11 h-11 bg-white rounded-xl flex items-center justify-center border-4 border-slate-200 shadow-[0_4px_0_0_rgba(226,232,240,1)] hover:scale-105 active:translate-y-1 active:shadow-none transition-all cursor-pointer"
              title={isMuted ? 'Unmute' : 'Mute'}
              id="hud-mute-btn"
            >
              {isMuted ? <VolumeX className="w-5 h-5 text-rose-500" /> : <Volume2 className="w-5 h-5 text-sky-500" />}
            </button>
            <button
              onClick={onPauseToggle}
              className="w-11 h-11 bg-white rounded-xl flex items-center justify-center border-4 border-slate-200 shadow-[0_4px_0_0_rgba(226,232,240,1)] hover:scale-105 active:translate-y-1 active:shadow-none transition-all cursor-pointer"
              title={isPaused ? 'Resume' : 'Pause'}
              id="hud-pause-btn"
            >
              {isPaused ? <Play className="w-5 h-5 text-emerald-500 fill-emerald-500" /> : <Pause className="w-5 h-5 text-amber-500 fill-amber-500" />}
            </button>
          </div>
        </div>
      </div>

      {/* Center Combo Popups Overlay */}
      <div className="flex flex-col items-center justify-center w-full self-center mb-12">
        {combo >= 2 && (
          <div className="bg-amber-950/80 backdrop-blur-sm border border-amber-400/40 px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 scale-110 animate-bounce" id="hud-combo-alert">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 fill-amber-400 animate-spin" />
            <span className="text-amber-400 text-xs font-bold font-mono tracking-wider">
              COMBO STREAK: <span className="text-white text-sm font-black">{combo}x</span>
            </span>
          </div>
        )}
      </div>

      {/* Bottom Bar: Ammo & Reload Alert */}
      <div className="flex justify-between items-end w-full">
        {/* Left Bottom Instruction helper */}
        <div className="hidden sm:block text-xs font-sans font-bold text-emerald-900 bg-white/95 p-3 rounded-2xl border-4 border-emerald-600 shadow-[0_4px_0_0_rgba(5,150,105,1)]">
          <span>🎯 Click target bottles • Press <kbd className="bg-emerald-600 text-white px-1.5 py-0.5 rounded text-[10px] border-b-2 border-emerald-800 font-bold">R</kbd> to reload cylinder</span>
        </div>
 
        {/* Right Bottom Ammo Cylinder HUD */}
        <div className="flex items-center gap-4 bg-white/95 border-4 border-amber-600 px-4 py-3 rounded-2xl shadow-[0_5px_0_0_rgba(180,83,9,1)] pointer-events-auto" id="hud-ammo-widget">
          {/* Mechanical cylinder wheel illustration */}
          <div className="relative w-12 h-12 flex items-center justify-center">
            <div 
              className={`absolute inset-0 rounded-full border-2 border-dashed border-amber-800 bg-amber-950/20 flex items-center justify-center ${
                isReloading ? 'animate-spin' : ''
              }`}
              style={{ animationDuration: '0.6s' }}
            >
              {/* Six Chambers slots in cylinder */}
              {Array.from({ length: 6 }).map((_, idx) => {
                const angle = (idx * 60 * Math.PI) / 180;
                const radius = 14;
                const cx = Math.cos(angle) * radius;
                const cy = Math.sin(angle) * radius;
                const isFull = idx < bulletsLeft;
 
                return (
                  <div
                    key={idx}
                    className={`absolute w-2.5 h-2.5 rounded-full transition-all duration-300 border ${
                      isFull 
                        ? 'bg-rose-500 border-rose-700 shadow shadow-rose-500/50' 
                        : 'bg-slate-300 border-slate-400'
                    }`}
                    style={{
                      transform: `translate(${cx}px, ${cy}px)`,
                    }}
                  />
                );
              })}
            </div>
            {/* Center pin of cartridge spinner */}
            <div className="absolute w-4 h-4 rounded-full bg-amber-600 border-2 border-amber-800 z-10 shadow flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-950" />
            </div>
          </div>
 
          <div className="flex flex-col">
            <div className="flex items-baseline gap-1">
              <span className={`text-3xl font-black font-mono leading-none tracking-tight ${bulletsLeft === 0 ? 'text-rose-600 animate-pulse' : 'text-slate-800'}`}>
                {bulletsLeft}
              </span>
              <span className="text-slate-400 font-mono text-sm">/</span>
              <span className="text-slate-500 font-mono text-sm font-semibold">6</span>
            </div>
            <div className="mt-0.5">
              {isReloading ? (
                <div className="flex items-center gap-1.5 text-[10px] uppercase font-mono tracking-wider text-sky-600 font-bold animate-pulse">
                  <RefreshCw className="w-3 h-3 animate-spin text-sky-600" />
                  <span>Loading...</span>
                </div>
              ) : bulletsLeft === 0 ? (
                <button
                  onClick={onReloadTrigger}
                  className="flex items-center gap-1 text-[10px] uppercase font-mono tracking-wider text-rose-600 hover:text-rose-700 font-bold animate-pulse cursor-pointer border-b-2 border-rose-600/30"
                  id="hud-reload-prompt-btn"
                >
                  <AlertCircle className="w-3 h-3 text-rose-600 animate-bounce" />
                  <span>RELOAD [R]</span>
                </button>
              ) : (
                <button
                  onClick={onReloadTrigger}
                  className="text-[10px] uppercase font-mono tracking-wider text-slate-500 hover:text-amber-600 transition-colors cursor-pointer flex items-center gap-1 font-bold"
                  id="hud-reload-option-btn"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Spin [R]</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
