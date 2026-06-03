import { UserProfile } from "../types";
import { Trophy, TrendingUp, Compass, Award } from "lucide-react";

interface PerformanceMatrixProps {
  user: UserProfile;
  matchHistory: { opponent: string; result: "VICTORY" | "DEFEAT"; game: string; time: string }[];
}

export default function PerformanceMatrix({ user, matchHistory }: PerformanceMatrixProps) {
  // Compute recent stats
  const winCount = user.wins;
  const lossCount = user.losses;
  const totalMatches = winCount + lossCount;
  const computedWinRate = totalMatches > 0 ? (winCount / totalMatches) * 100 : user.winRate;

  // Compute dummy metrics for visual aesthetic richness
  const barHeights = [45, 60, 40, 85, 55, 95, 70, 80];

  return (
    <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 p-5 rounded-3xl w-full flex flex-col gap-4 shadow-xl" id="perf-matrix">
      <div className="flex items-center justify-between border-b border-slate-800/60 pb-2.5 shrink-0">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-indigo-400" />
          <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-400">
            PERSONAL PILOT RECORD & RANK STATUS
          </h3>
        </div>
        <div className="flex gap-4 text-[10px] font-mono text-slate-500">
          <span>SESSIONS: <strong className="text-white">{totalMatches}</strong></span>
          <span>SYSTEM_ELO: <strong className="text-white">{user.elo}</strong></span>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
        
        {/* Col 1: Rank Status Card */}
        <div className="md:col-span-3 bg-slate-950/60 p-4 rounded-2xl border border-slate-800/40 flex flex-col justify-between">
          <div>
            <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest">
              ACCREDITATION LEVEL
            </span>
            <h4 className="text-md font-extrabold text-white uppercase tracking-tight mt-1 flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              {user.elo >= 1800 ? "Grandmaster" : user.elo >= 1500 ? "Master Tier" : "Active Contender"}
            </h4>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs font-mono text-slate-400 border-t border-slate-900 pt-2.5">
            <span>CURRENT LOBBY RANK</span>
            <span className="text-indigo-400 font-bold">#{user.elo >= 1800 ? "S_CLASS" : user.elo >= 1500 ? "A_CLASS" : "B_CLASS"}</span>
          </div>
        </div>

        {/* Col 2: Score Records */}
        <div className="md:col-span-3 bg-slate-950/60 p-4 rounded-2xl border border-slate-800/40 flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest">
                WIN / LOSS RATIO
              </span>
              <p className="text-2xl font-black font-mono text-emerald-400 tracking-tight mt-1">
                {computedWinRate.toFixed(1)}%
              </p>
            </div>
            <div className="text-right text-xs font-mono">
              <div className="text-emerald-400 font-bold">{winCount} WINS</div>
              <div className="text-rose-400 font-bold">{lossCount} LOSSES</div>
            </div>
          </div>
          <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden mt-3">
            <div
              className="bg-gradient-to-r from-emerald-500 to-indigo-500 h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${Math.max(5, computedWinRate)}%` }}
            ></div>
          </div>
        </div>

        {/* Col 3: SVG Dominance Graph */}
        <div className="md:col-span-3 bg-slate-950/60 p-3 rounded-2xl border border-slate-800/40 flex flex-col justify-between min-h-[90px]">
          <div className="flex justify-between items-center px-1">
            <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest">
              DOMINANCE TIMELINE
            </span>
            <span className="text-[8px] font-mono text-indigo-400 tracking-tighter uppercase">4D SENSORY PULSE</span>
          </div>
          <div className="flex items-end gap-1.5 h-12 px-1 mt-2">
            {barHeights.map((h, idx) => (
              <div
                key={idx}
                className="flex-1 bg-indigo-500/10 border-t border-indigo-500/40 hover:border-indigo-400 rounded-t transition-all duration-305 hover:bg-indigo-500/30"
                style={{ height: `${h}%` }}
                title={`Pulse metric ${idx + 1}`}
              ></div>
            ))}
          </div>
        </div>

        {/* Col 4: Live Match History Feed */}
        <div className="md:col-span-3 bg-slate-950/60 p-3 rounded-2xl border border-slate-800/40 flex flex-col justify-between min-h-[90px]">
          <span className="text-[9px] font-mono font-black text-slate-500 uppercase tracking-widest mb-1.5 block">
            HISTORIC ENCOUNTERS
          </span>
          <div className="space-y-1.5 max-h-[72px] overflow-y-auto pr-1">
            {matchHistory.length === 0 ? (
              <div className="text-[10px] font-mono text-slate-600 italic">No matches cached in memory grid.</div>
            ) : (
              matchHistory.slice(0, 2).map((m, idx) => (
                <div
                  key={idx}
                  className="flex justify-between items-center text-[10px] p-1.5 bg-slate-900/50 rounded-lg border border-slate-800/60"
                >
                  <div className="flex flex-col">
                    <span className="text-slate-350 font-mono font-bold truncate max-w-[100px]">{m.opponent}</span>
                    <span className="text-[8px] text-slate-500 uppercase">[{m.game}]</span>
                  </div>
                  <span
                    className={`text-[9px] font-bold font-mono px-1.5 py-0.5 rounded ${
                      m.result === "VICTORY"
                        ? "text-emerald-400 bg-emerald-500/10"
                        : "text-rose-400 bg-rose-500/10"
                    }`}
                  >
                    {m.result}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

