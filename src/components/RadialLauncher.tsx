import { useState } from "react";
import { GameID, GameMetadata, GAMES_LIST } from "../types";

interface RadialLauncherProps {
  onSelectGame: (gameId: GameID) => void;
  selectedGameId: GameID | null;
  activeRoomsCount: number;
}

export default function RadialLauncher({ onSelectGame, selectedGameId, activeRoomsCount }: RadialLauncherProps) {
  const [hoveredGame, setHoveredGame] = useState<GameMetadata | null>(null);

  // Layout calculations
  const totalGames = GAMES_LIST.length;
  const radius = 175; // radius in pixels

  return (
    <div className="relative w-full h-[500px] flex items-center justify-center select-none" id="radial-launcher">
      {/* Background radial soft light gradient */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(99,102,241,0.12)_0%,_transparent_70%)] animate-pulse pointer-events-none"></div>

      {/* Orbit Rings indicators */}
      <div className="absolute w-[350px] h-[350px] border border-slate-800/60 rounded-full border-dashed pointer-events-none"></div>
      <div className="absolute w-[180px] h-[180px] border border-slate-900 rounded-full border-dotted pointer-events-none"></div>

      {/* Central Reacting Avatar */}
      <div className="relative z-10 flex flex-col items-center justify-center">
        <div className="w-36 h-36 bg-indigo-600/10 rounded-full flex items-center justify-center border-2 border-indigo-500/40 shadow-[0_0_40px_rgba(99,102,241,0.25)] transition-all duration-300 transform hover:scale-105">
          <span className="text-6xl select-none animate-bounce" style={{ animationDuration: "3s" }}>
            {hoveredGame ? hoveredGame.emoji : "👾"}
          </span>
        </div>
        
        {/* Central status pill */}
        <div className="absolute -top-3 bg-slate-950 px-3 py-1 rounded-full border border-indigo-500/50 text-[9px] font-bold font-mono tracking-wider shadow">
          {hoveredGame ? hoveredGame.name.toUpperCase() : "AI READY"}
        </div>
        
        <div className="absolute -bottom-3 bg-slate-950 px-3 py-1 rounded-full border border-purple-500/50 text-[9px] font-bold font-mono tracking-wider shadow">
          {hoveredGame ? hoveredGame.difficulty.toUpperCase() : `${activeRoomsCount} SECURE ROOMS`}
        </div>
      </div>

      {/* Radial Game Cards arranged mathematically */}
      {GAMES_LIST.map((game, idx) => {
        const angle = (idx * 2 * Math.PI) / totalGames - Math.PI / 2; // offset -90deg so first is at top
        const x = Math.round(radius * Math.cos(angle));
        const y = Math.round(radius * Math.sin(angle));

        return (
          <div
            key={game.id}
            className="absolute transition-all duration-300 transform hover:scale-110 z-20 group"
            style={{
              transform: `translate(${x}px, ${y}px)`,
            }}
            onMouseEnter={() => setHoveredGame(game)}
            onMouseLeave={() => setHoveredGame(null)}
            onClick={() => onSelectGame(game.id)}
          >
            {/* Elegant micro card layout */}
            <button className="w-14 h-14 bg-slate-900 hover:bg-slate-950 border border-slate-850 hover:border-indigo-400 rounded-xl flex flex-col items-center justify-center shadow-xl cursor-pointer transition-all">
              <span className="text-2xl text-white select-none transition-transform duration-300 group-hover:scale-110">
                {game.emoji}
              </span>
              <span className="text-[7.5px] font-bold font-sans tracking-wide text-slate-500 group-hover:text-slate-300 uppercase truncate max-w-[50px] mt-1">
                {game.name}
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
