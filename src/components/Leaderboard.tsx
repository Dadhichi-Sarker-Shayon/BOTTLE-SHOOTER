/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Trophy, Star, ShieldAlert, Award, Calendar } from 'lucide-react';

export interface LeaderboardEntry {
  name: string;
  score: number;
  level: number;
  maxCombo: number;
  date: string;
}

interface LeaderboardProps {
  score: number;
  levelReached: number;
  maxCombo: number;
  justEnded: boolean;
}

export default function Leaderboard({ score, levelReached, maxCombo, justEnded }: LeaderboardProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [playerName, setPlayerName] = useState('');
  const [hasSubmitted, setHasSubmitted] = useState(false);

  useEffect(() => {
    // Load leaderboard
    let saved = localStorage.getItem('bottle_shooter_leaderboard_v1');
    let data: LeaderboardEntry[] = [];

    if (saved) {
      try {
        data = JSON.parse(saved);
      } catch (_) {
        data = [];
      }
    }

    // Seed default scores if empty to make it look professional
    if (data.length === 0) {
      data = [
        { name: 'WyattEarp_X', score: 4800, level: 4, maxCombo: 12, date: '1881-10-26' },
        { name: 'Calamity_Jane', score: 3500, level: 3, maxCombo: 9, date: '2026-03-01' },
        { name: 'Billy_The_Kid', score: 2800, level: 3, maxCombo: 7, date: '2026-05-15' },
        { name: 'SlingShotPro', score: 1900, level: 2, maxCombo: 5, date: '2026-06-18' },
      ];
      localStorage.setItem('bottle_shooter_leaderboard_v1', JSON.stringify(data));
    }

    // Sort descending by score
    data.sort((a, b) => b.score - a.score);
    setEntries(data.slice(0, 5)); // Keep top 5
  }, []);

  const handleScoreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim()) return;

    const trimmedName = playerName.trim().substring(0, 16); // limit length
    const newEntry: LeaderboardEntry = {
      name: trimmedName,
      score,
      level: levelReached,
      maxCombo,
      date: new Date().toISOString().split('T')[0],
    };

    let saved = localStorage.getItem('bottle_shooter_leaderboard_v1');
    let data: LeaderboardEntry[] = [];
    if (saved) {
      try {
        data = JSON.parse(saved);
      } catch (_) {
        data = [];
      }
    }

    data.push(newEntry);
    data.sort((a, b) => b.score - a.score);
    const topRuns = data.slice(0, 6);

    localStorage.setItem('bottle_shooter_leaderboard_v1', JSON.stringify(topRuns));
    setEntries(topRuns.slice(0, 5));
    setHasSubmitted(true);
  };

  return (
    <div className="bg-white border-4 border-amber-600 p-5 rounded-3xl shadow-[0_5px_0_0_rgba(180,83,9,1)] text-slate-800 w-full" id="leaderboard-panel">
      {/* Submit high score form only if game just ended, and score is high */}
      {justEnded && !hasSubmitted && score > 0 && (
        <form onSubmit={handleScoreSubmit} className="mb-6 p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 flex flex-col gap-3" id="leaderboard-submit-form">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-600 animate-bounce" />
            <h4 className="font-black text-xs text-amber-950 uppercase tracking-wide">Register Your Initials!</h4>
          </div>
          <p className="text-xs text-slate-700 leading-tight">
            You scored <span className="text-amber-700 font-black">{score}</span> points at Level {levelReached}. Claim your entry on the scoreboard:
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="YOUR NAME"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-white border-2 border-slate-300 text-xs focus:outline-none focus:border-amber-500 flex-1 uppercase font-mono tracking-wider font-extrabold text-slate-800"
              maxLength={12}
              required
              id="leaderboard-name-input"
            />
            <button
              type="submit"
              className="px-4 py-1.5 bg-amber-400 hover:bg-amber-300 text-amber-950 font-black rounded-lg border-2 border-amber-600 shadow-[0_2px_0_0_rgba(180,83,9,1)] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer text-xs"
              id="leaderboard-submit-btn"
            >
              Sign Score Page
            </button>
          </div>
        </form>
      )}

      {/* Leaderboard Titles */}
      <div className="flex items-center gap-2 mb-3 bg-slate-100 p-2 rounded-xl">
        <Trophy className="w-5 h-5 text-amber-600" />
        <h4 className="font-extrabold text-xs text-slate-800 font-sans tracking-wide uppercase">Top Marksmen Standings</h4>
      </div>

      {/* Leaderboard Table rows */}
      <div className="space-y-2" id="leaderboard-table">
        {entries.map((entry, index) => {
          let rowColor = 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800';
          let medalEmoji = '•';
          if (index === 0) {
            rowColor = 'border-amber-400 bg-amber-100/75 text-amber-950 font-bold';
            medalEmoji = '🏆';
          } else if (index === 1) {
            rowColor = 'border-slate-300 bg-slate-100/75 text-slate-900 font-bold';
            medalEmoji = '🥈';
          } else if (index === 2) {
            rowColor = 'border-orange-300 bg-orange-100/50 text-orange-950 font-bold';
            medalEmoji = '🥉';
          }

          return (
            <div 
              key={index}
              className={`flex items-center justify-between p-2.5 rounded-xl border-2 text-xs font-mono transition-all ${rowColor}`}
            >
              <div className="flex items-center gap-2 truncate">
                <span className="w-5 text-center font-bold text-slate-900">{medalEmoji}</span>
                <span className="font-black uppercase tracking-wide truncate text-slate-900">{entry.name}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0 pl-2">
                <div className="text-right">
                  <span className="text-[8px] text-slate-500 block leading-tight font-sans font-bold">COMBO</span>
                  <span className="font-extrabold text-slate-805 text-[11px]">{entry.maxCombo}x</span>
                </div>
                <div className="text-right">
                  <span className="text-[8px] text-slate-500 block leading-tight font-sans font-bold">LANE</span>
                  <span className="font-extrabold text-slate-805 text-[11px]">{entry.level}</span>
                </div>
                <div className="text-right pl-2 border-l-2 border-slate-200">
                  <span className="font-black text-rose-600 text-sm leading-none">{entry.score}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
