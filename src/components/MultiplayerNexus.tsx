import { useState, FormEvent } from "react";
import { GameID, RoomData } from "../types";

interface MultiplayerNexusProps {
  onlineRoom: RoomData | null;
  onCreateRoom: (gameId: GameID) => void;
  onJoinRoom: (roomId: string) => void;
  onLeaveRoom: () => void;
  isFirebaseActive: boolean;
  gameInProgress: boolean;
  selectedGameId: GameID | null;
  botDifficulty: "Easy" | "Medium" | "Hard";
  onChangeBotDifficulty: (difficulty: "Easy" | "Medium" | "Hard") => void;
}

export default function MultiplayerNexus({
  onlineRoom,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  isFirebaseActive,
  gameInProgress,
  selectedGameId,
  botDifficulty,
  onChangeBotDifficulty
}: MultiplayerNexusProps) {
  const [roomCodeInput, setRoomCodeInput] = useState("");

  const handleJoin = (e: FormEvent) => {
    e.preventDefault();
    if (!roomCodeInput.trim()) return;
    onJoinRoom(roomCodeInput.trim().toUpperCase());
    setRoomCodeInput("");
  };

  const handleCreate = () => {
    // If no game is selected, default to 'chess'
    const gameToCreate = selectedGameId || "chess";
    onCreateRoom(gameToCreate);
  };

  return (
    <div className="bg-slate-950/80 backdrop-blur-md border border-slate-800/80 p-4.5 rounded-2xl flex-1 shadow-xl text-slate-100 flex flex-col h-full overflow-hidden" id="multiplayer-nexus">
      <h3 className="text-xs font-black uppercase tracking-widest text-slate-450 mb-3.5 shrink-0 flex items-center justify-between">
        <span>🎮 MULTIPLAYER LOBBY NEXUS</span>
        <span className="text-[8px] font-mono font-normal text-indigo-400">P2P NETWORK ONLINE</span>
      </h3>

      {onlineRoom ? (
        // Active multiplayer room status
        <div className="space-y-4 flex-1 flex flex-col justify-between">
          <div className="space-y-3 font-sans">
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-mono font-bold">Matching Lobby ID</p>
              <p className="text-lg font-mono font-black text-white bg-indigo-500/10 border border-indigo-500/25 inline-block px-3.5 py-1.5 rounded-xl tracking-wider select-text">
                {onlineRoom.roomId}
              </p>
            </div>

            <div className="space-y-1.5 text-xs font-sans">
              <div className="flex justify-between items-center py-1 border-b border-slate-900">
                <span className="text-slate-400 font-mono text-[10px] uppercase">Host:</span>
                <span className="font-bold text-slate-250 truncate max-w-[120px]">{onlineRoom.hostName}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-900">
                <span className="text-slate-400 font-mono text-[10px] uppercase">Guest:</span>
                <span className="font-bold text-slate-200 truncate max-w-[120px]">{onlineRoom.guestName || "WAITING FOR OPPONENT..."}</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-slate-400 font-mono text-[10px] uppercase">Status:</span>
                <span className={`font-mono text-[11px] font-bold uppercase tracking-wide ${onlineRoom.status === "playing" ? "text-emerald-400" : "text-amber-400"}`}>
                  {onlineRoom.status}
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={onLeaveRoom}
            className="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs py-2.5 rounded-xl transition-all shadow select-none cursor-pointer"
          >
            DISCONNECT ROOM
          </button>
        </div>
      ) : (
        // Closed lobby match-making operations
        <div className="space-y-3 flex-1 flex flex-col justify-between">
          <div className="space-y-3">
            <button
              onClick={handleCreate}
              className="w-full bg-gradient-to-r from-indigo-600 to-violet-650 text-white hover:from-indigo-550 hover:to-violet-600 py-3 rounded-xl font-bold text-xs tracking-wide shadow-md shadow-indigo-650/15 select-none cursor-pointer active:scale-95 border border-indigo-500/20"
            >
              CREATE PRIVATE MATCH LOBBY
            </button>
            
            <p className="text-[9px] text-slate-500 font-mono text-center tracking-widest uppercase">— OR CONNECT TO CODE SECTOR —</p>
            
            <form onSubmit={handleJoin} className="relative">
              <input
                type="text"
                value={roomCodeInput}
                onChange={(e) => setRoomCodeInput(e.target.value)}
                placeholder="ENTER 6-DIGIT CODE"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 px-4 text-xs font-mono placeholder:text-slate-600 text-slate-200 outline-none focus:border-indigo-500 transition-all uppercase tracking-widest"
              />
              <button
                type="submit"
                className="absolute right-2 top-1.5 bg-indigo-600 hover:bg-indigo-500 border border-indigo-500/30 text-white px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all select-none cursor-pointer active:scale-95"
              >
                JOIN
              </button>
            </form>
          </div>

          {!isFirebaseActive && (
            <p className="text-[8.5px] text-slate-500 italic leading-snug text-center opacity-85 mt-2 font-mono">
              REAL-TIME SYNC: Local mode active. Login or activate database state listeners to share match links.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
