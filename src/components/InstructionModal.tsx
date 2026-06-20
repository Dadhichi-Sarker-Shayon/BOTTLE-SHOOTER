/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Target, X, RefreshCw, Sparkles, Flame, Volume2 } from 'lucide-react';

interface InstructionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function InstructionModal({ isOpen, onClose }: InstructionModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in" id="instruction-modal">
      <div className="relative bg-white border-8 border-sky-600/30 p-6 rounded-3xl max-w-xl w-full shadow-2xl flex flex-col gap-5 text-slate-800 max-h-[90vh] overflow-y-auto" id="instruction-panel">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-900 transition-colors p-1.5 cursor-pointer bg-slate-100 rounded-full hover:scale-105"
          id="instruction-close-btn"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 border-b-2 border-slate-200 pb-4">
          <div className="bg-rose-100 p-2 rounded-2xl border-2 border-rose-500">
            <Target className="w-6 h-6 text-rose-600 animate-pulse" />
          </div>
          <div>
            <h2 className="text-xl font-black font-sans tracking-tight text-slate-900 leading-tight">Shooting Range Rulebook</h2>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Master trajectories and targets to stack points</p>
          </div>
        </div>

        {/* Content Section */}
        <div className="flex flex-col gap-5 text-sm font-sans">
          {/* Section 1: Keyboard / Mouse Controls */}
          <div>
            <h3 className="text-[10px] uppercase font-mono tracking-widest text-rose-600 mb-2 font-black">Gun Controls</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-start gap-2.5 bg-slate-50 p-2.5 rounded-xl border-2 border-slate-100">
                <div className="text-xl">🎯</div>
                <div>
                  <span className="block text-xs font-black text-slate-900">Aim Crosshair</span>
                  <span className="text-[11px] text-slate-600">Hover your pointer/mouse over the bottles. Reticle turns red.</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5 bg-slate-50 p-2.5 rounded-xl border-2 border-slate-100">
                <div className="text-xl">💥</div>
                <div>
                  <span className="block text-xs font-black text-slate-900">Click / Tap to Shoot</span>
                  <span className="text-[11px] text-slate-600">Pull trigger to fire. Splatters bottle shards & drops shiny brass!</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5 bg-slate-50 p-2.5 rounded-xl border-2 border-slate-100">
                <div className="text-xl">🔄</div>
                <div>
                  <span className="block text-xs font-black text-slate-900">Reload Cylinder [R]</span>
                  <span className="text-[11px] text-slate-600">Press R (keyboard) or tap the bottom right ammo badge.</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5 bg-slate-50 p-2.5 rounded-xl border-2 border-slate-100">
                <div className="text-xl">🔊</div>
                <div>
                  <span className="block text-xs font-black text-slate-900">Arcade Audio Synth</span>
                  <span className="text-[11px] text-slate-600">Turn music/sfx on/off with realistic physical synthesizer nodes!</span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Bottle Score Card */}
          <div>
            <h3 className="text-[10px] uppercase font-mono tracking-widest text-rose-600 mb-2.5 font-black">Target Bottle Manifest</h3>
            <div className="space-y-2">
              {/* Bottle 1 */}
              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border-2 border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-3.5 h-7 bg-emerald-600 rounded-sm outline outline-1 outline-emerald-400 border border-neutral-900 shadow" />
                  <div>
                    <span className="block text-xs font-extrabold text-slate-800">Emerald Standard</span>
                    <span className="text-[10px] text-slate-500 leading-none">Moves gently on physical wooden shelves.</span>
                  </div>
                </div>
                <span className="font-mono text-xs font-black text-emerald-600">+100 Pts</span>
              </div>

              {/* Bottle 2 */}
              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border-2 border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-3.5 h-7 bg-sky-500 rounded-sm outline outline-1 outline-sky-300 border border-neutral-900 shadow" />
                  <div>
                    <span className="block text-xs font-extrabold text-slate-800">Speedy Cobalt</span>
                    <span className="text-[10px] text-slate-500 leading-none">Glides horizontally along runways. Needs quick leading aims!</span>
                  </div>
                </div>
                <span className="font-mono text-xs font-black text-sky-600">+200 Pts</span>
              </div>

              {/* Bottle 3 */}
              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border-2 border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-3.5 h-7 bg-purple-500 rounded-sm outline outline-1 outline-purple-300 border border-neutral-900 shadow" />
                  <div>
                    <span className="block text-xs font-extrabold text-slate-800">Helium Float-up</span>
                    <span className="text-[10px] text-slate-500 leading-none">Floats upward with swaying drift coordinates.</span>
                  </div>
                </div>
                <span className="font-mono text-xs font-black text-purple-600">+300 Pts</span>
              </div>

              {/* Bottle 4 */}
              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border-2 border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-3.5 h-7 bg-amber-500 rounded-sm outline outline-1 outline-yellow-300 border border-neutral-900 shadow" />
                  <div>
                    <span className="block text-xs font-extrabold text-slate-800">Golden Special</span>
                    <span className="text-[10px] text-slate-500 leading-none">Rare and super-speedy! Restores +1 bullet instantly on break.</span>
                  </div>
                </div>
                <span className="font-mono text-xs font-black text-amber-600">+400 Pts</span>
              </div>

              {/* Bottle 5 */}
              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border-2 border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 bg-red-600 border-2 border-dashed border-red-400 rounded-sm flex items-center justify-center">
                    <span className="text-[9px] font-bold text-white leading-none font-mono">TNT</span>
                  </div>
                  <div>
                    <span className="block text-xs font-extrabold text-slate-800">Volatile TNT Crate</span>
                    <span className="text-[10px] text-slate-500 leading-none">Explodes when shot, shattering ALL nearby objects!</span>
                  </div>
                </div>
                <span className="font-mono text-xs font-black text-red-600">Chain Reaction</span>
              </div>
            </div>
          </div>

          {/* Section 3: Combos & Rules */}
          <div className="bg-amber-100 border-2 border-amber-300 p-3 rounded-2xl flex items-start gap-2.5">
            <Flame className="w-5 h-5 text-amber-600 shrink-0 mt-0.5 animate-pulse" />
            <div className="text-xs text-amber-950 font-semibold leading-relaxed">
              <span className="font-black block text-sm mb-0.5">Golden Multipliers (Streak Combo)</span>
              Keep hits going! Every consecutive hit builds a Combo Multiplier. Score multipliers cap at <span className="text-white font-extrabold text-xs bg-amber-600 px-1.5 py-0.5 rounded-md">5x</span>. Shooting TNT triggers massive chains of combo scores automatically. Letting a bottle slide away or shooting empty space breaks your streak!
            </div>
          </div>
        </div>

        {/* Footer */}
        <button
          onClick={onClose}
          className="w-full py-3.5 mt-2 bg-amber-400 hover:bg-amber-300 text-amber-950 font-black rounded-2xl border-4 border-amber-650 shadow-[0_5px_0_0_rgba(180,83,9,1)] active:translate-y-1 active:shadow-none transition-all cursor-pointer text-center text-sm"
          id="instruction-understand-btn"
        >
          Sounds Good, Let's Play!
        </button>
      </div>
    </div>
  );
}
