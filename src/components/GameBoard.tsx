import { useState, useEffect } from "react";
import { GameID, GAMES_LIST, Move, RoomData } from "../types";
import {
  getInitialBoard,
  getBotMove,
  checkGameOver,
  GameStateRep,
  ChessSquare
} from "../games/gameEngines";
import { ArrowLeft, Bot, HelpCircle, Swords, Users, Volume2, VolumeX } from "lucide-react";

interface GameBoardProps {
  gameId: GameID;
  onExit: () => void;
  onAddCommentary: (text: string, isHint?: boolean) => void;
  onAddHistory: (opponent: string, result: "VICTORY" | "DEFEAT", game: string) => void;
  onIncrementWinsLosses: (isWin: boolean) => void;
  onlineRoom: RoomData | null;
  onUpdateOnlineBoard: (boardState: GameStateRep, nextTurn: "player1" | "player2", winner?: "player1" | "player2" | "draw" | null) => void;
  currentPlayerRole: "player1" | "player2" | null; // For online multiplayer matching
  botDifficulty: "Easy" | "Medium" | "Hard";
  isVoiceEnabled: boolean;
  setIsVoiceEnabled: (enabled: boolean) => void;
}

export default function GameBoard({
  gameId,
  onExit,
  onAddCommentary,
  onAddHistory,
  onIncrementWinsLosses,
  onlineRoom,
  onUpdateOnlineBoard,
  currentPlayerRole,
  botDifficulty,
  isVoiceEnabled,
  setIsVoiceEnabled
}: GameBoardProps) {
  const metadata = GAMES_LIST.find((g) => g.id === gameId)!;

  // Game UI setups
  const [playMode, setPlayMode] = useState<"vs_bot" | "local_2p" | "online">("vs_bot");
  const [board, setBoard] = useState<GameStateRep>(getInitialBoard(gameId));
  const [turn, setTurn] = useState<"player1" | "player2">("player1");
  const [selectedCell, setSelectedCell] = useState<number | null>(null);
  const [winner, setWinner] = useState<"player1" | "player2" | "draw" | null>(null);
  const [winMessage, setWinMessage] = useState<string>("");
  const [isBotThinking, setIsBotThinking] = useState(false);
  const [showRules, setShowRules] = useState(false);

  // Synchronize board state if we are inside an active live online game
  useEffect(() => {
    if (onlineRoom && playMode === "online") {
      try {
        const remoteState = JSON.parse(onlineRoom.boardState) as GameStateRep;
        setBoard(remoteState);
        setTurn(onlineRoom.turn);
        setWinner(onlineRoom.winner || null);
        if (onlineRoom.winner) {
          setWinMessage(onlineRoom.winner === "draw" ? "The tournament concluded in a Draw!" : "A player dominated the arena!");
        }
      } catch (e) {
        console.error("Board sync parsing failed:", e);
      }
    }
  }, [onlineRoom, playMode]);

  // Handle setting online mode automatically if we are bound to an online room
  useEffect(() => {
    if (onlineRoom) {
      setPlayMode("online");
    } else {
      setPlayMode("vs_bot");
    }
  }, [onlineRoom]);

  // Reset board
  const handleReset = () => {
    setBoard(getInitialBoard(gameId));
    setTurn("player1");
    setWinner(null);
    setWinMessage("");
    setSelectedCell(null);
    onAddCommentary(`Match restarted in ${gameId.toUpperCase()} Mode.`);
  };

  // Run Gemini commentary proxy call
  const triggerCommentary = async (lastMoveDesc: string, updatedBoard: GameStateRep) => {
    try {
      const bText = JSON.stringify(updatedBoard);
      const res = await fetch("/api/commentary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameId: metadata.name,
          boardText: bText.substring(0, 400),
          playerText: `P1 (Host) vs P2 (Guest/Bot). Currently ${turn}'s turn.`,
          lastMove: lastMoveDesc,
        }),
      });
      const data = await res.json();
      if (data.text) {
        onAddCommentary(data.text);
      }
    } catch (err) {
      console.error("Commentary fetch issue:", err);
    }
  };

  // Handle general click placements on any game coordinate
  const handleCellClick = (r: number, c: number, index?: number) => {
    if (winner) return;

    // Guard turn in online multiplayer matches
    if (playMode === "online") {
      if (!currentPlayerRole) return;
      if (turn !== currentPlayerRole) {
        onAddCommentary("Wait for your opponent's move!", true);
        return;
      }
    }

    let moveMade = false;
    let moveDescription = "";
    const updated = JSON.parse(JSON.stringify(board)) as GameStateRep;

    // --- CHESS LOGIC ---
    if (gameId === "chess" && typeof index === "number") {
      const chess = updated.chess || [];
      if (selectedCell === null) {
        // Select piece
        if (chess[index].player === turn) {
          setSelectedCell(index);
        }
      } else {
        // Perform move or change selection
        if (chess[index].player === turn) {
          setSelectedCell(index); // change piece selection
        } else {
          // Execute Chess Move
          const activePiece = chess[selectedCell];
          chess[index] = activePiece;
          chess[selectedCell] = { type: "", player: "" };
          updated.chess = chess;
          setSelectedCell(null);
          moveMade = true;
          const fromLoc = `${String.fromCharCode(97 + (selectedCell % 8))}${8 - Math.floor(selectedCell / 8)}`;
          const toLoc = `${String.fromCharCode(97 + (index % 8))}${8 - Math.floor(index / 8)}`;
          moveDescription = `${turn === "player1" ? "White" : "Black"} moves ${activePiece.type.toUpperCase()} from ${fromLoc} to ${toLoc}`;
        }
      }
    }

    // --- TIC-TAC-TOE LOGIC ---
    else if (gameId === "tictactoe" && typeof index === "number") {
      const b3 = updated.tictactoe || Array(9).fill("");
      if (b3[index] === "") {
        b3[index] = turn === "player1" ? "X" : "O";
        updated.tictactoe = b3;
        moveMade = true;
        moveDescription = `${turn === "player1" ? "Cross" : "Circle"} places mark on tile ${index + 1}`;
      }
    }

    // --- CONNECT 4 LOGIC ---
    else if (gameId === "connect4") {
      const c4 = updated.connect4 || [];
      // Drop disc into the clicked column
      let rowPlaced = -1;
      for (let row = 5; row >= 0; row--) {
        if (c4[row][c] === "") {
          c4[row][c] = turn === "player1" ? "R" : "Y";
          rowPlaced = row;
          break;
        }
      }
      if (rowPlaced !== -1) {
        updated.connect4 = c4;
        moveMade = true;
        moveDescription = `${turn === "player1" ? "Red" : "Yellow"} drops token in Column ${c + 1}`;
      }
    }

    // --- REVERSI LOGIC ---
    else if (gameId === "reversi") {
      const rev = updated.reversi || [];
      if (rev[r][c] === "") {
        const myCoin = turn === "player1" ? "B" : "W";
        const enemyCoin = turn === "player1" ? "W" : "B";
        const flips: { r: number; c: number }[] = [];

        // Check 8 directions
        for (const dr of [-1, 0, 1]) {
          for (const dc of [-1, 0, 1]) {
            if (dr === 0 && dc === 0) continue;
            let tr = r + dr;
            let tc = c + dc;
            const path: { r: number; c: number }[] = [];
            while (tr >= 0 && tr < 8 && tc >= 0 && tc < 8 && rev[tr][tc] === enemyCoin) {
              path.push({ r: tr, c: tc });
              tr += dr;
              tc += dc;
            }
            if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8 && rev[tr][tc] === myCoin) {
              flips.push(...path);
            }
          }
        }

        if (flips.length > 0) {
          rev[r][c] = myCoin;
          for (const f of flips) {
            rev[f.r][f.c] = myCoin;
          }
          updated.reversi = rev;
          moveMade = true;
          moveDescription = `${turn === "player1" ? "Black" : "White"} brackets and flips ${flips.length} disks at [Row ${r + 1}, Col ${c + 1}]`;
        } else {
          onAddCommentary("Invalid placement. Ensure your piece brackets opponent disks!", true);
        }
      }
    }

    // --- CHECKERS LOGIC ---
    else if (gameId === "checkers") {
      const che = updated.checkers || [];
      if (selectedCell === null) {
        if (che[r][c].player === turn) {
          setSelectedCell(r * 8 + c);
        }
      } else {
        const fr = Math.floor(selectedCell / 8);
        const fc = selectedCell % 8;
        if (che[r][c].player === turn) {
          setSelectedCell(r * 8 + c);
        } else {
          const piece = che[fr][fc];
          const isJump = Math.abs(r - fr) === 2 && Math.abs(c - fc) === 2;
          const isStep = Math.abs(r - fr) === 1 && Math.abs(c - fc) === 1;

          if (isStep && che[r][c].player === "") {
            // normal move
            che[r][c] = piece;
            che[fr][fc] = { type: "", player: "" };
            if (r === (turn === "player1" ? 0 : 7)) che[r][c].type = "king";
            updated.checkers = che;
            setSelectedCell(null);
            moveMade = true;
            moveDescription = `Checker moves diagonally to [Row ${r + 1}, Col ${c + 1}]`;
          } else if (isJump && che[r][c].player === "") {
            // jumping capture
            const mr = (r + fr) / 2;
            const mc = (c + fc) / 2;
            if (che[mr][mc].player !== "" && che[mr][mc].player !== turn) {
              che[mr][mc] = { type: "", player: "" }; // remove capture
              che[r][c] = piece;
              che[fr][fc] = { type: "", player: "" };
              if (r === (turn === "player1" ? 0 : 7)) che[r][c].type = "king";
              updated.checkers = che;
              setSelectedCell(null);
              moveMade = true;
              moveDescription = `Jump attack capture successfully lands at [Row ${r + 1}, Col ${c + 1}]`;
            }
          }
        }
      }
    }

    // --- OTHER SIMULATED BOARD PATH VALUES ---
    else {
      // General click-to-place simplified stone mapping
      if (gameId === "go") {
        const boardGo = updated.go || [];
        if (boardGo[r][c] === "") {
          boardGo[r][c] = turn === "player1" ? "B" : "W";
          updated.go = boardGo;
          moveMade = true;
          moveDescription = `Stone aligned at intersection [Row ${r + 1}, Col ${c + 1}]`;
        }
      } else {
        // Fallback fast turn stepper
        moveMade = true;
        moveDescription = `Piece positioned tactical value shift in ${gameId.toUpperCase()}`;
      }
    }

    if (moveMade) {
      setBoard(updated);
      onAddCommentary(moveDescription);

      // Check game outcome
      const res = checkGameOver(gameId, updated);
      if (res) {
        setWinner(res.winner);
        setWinMessage(res.explanation);
        onIncrementWinsLosses(res.winner === "player1");
        onAddHistory(playMode === "online" ? "Online Opponent" : "AI Bot Vector", res.winner === "player1" ? "VICTORY" : "DEFEAT", metadata.name);
        
        if (playMode === "online") {
          onUpdateOnlineBoard(updated, turn, res.winner);
        }
        triggerCommentary(`Match Over! ${res.explanation}`, updated);
      } else {
        // Toggle turn
        const nextTurn = turn === "player1" ? "player2" : "player1";
        setTurn(nextTurn);
        
        if (playMode === "online") {
          onUpdateOnlineBoard(updated, nextTurn, null);
        }
        
        triggerCommentary(moveDescription, updated);

        // Run bot reply automatically if Single Player
        if (playMode === "vs_bot" && nextTurn === "player2") {
          setIsBotThinking(true);
          setTimeout(() => {
            try {
              const botResult = getBotMove(gameId, updated, "player2", botDifficulty);
              setBoard(botResult.updatedState);
              setTurn("player1");
              onAddCommentary(botResult.description);
              
              // check bot outcome
              const botOver = checkGameOver(gameId, botResult.updatedState);
              if (botOver) {
                setWinner(botOver.winner);
                setWinMessage(botOver.explanation);
                onIncrementWinsLosses(botOver.winner === "player1");
                onAddHistory("Smart Bot Alpha", botOver.winner === "player1" ? "VICTORY" : "DEFEAT", metadata.name);
                triggerCommentary(`Loss! Bot won. ${botOver.explanation}`, botResult.updatedState);
              } else {
                triggerCommentary(botResult.description, botResult.updatedState);
              }
            } catch (err) {
              console.error(err);
            } finally {
              setIsBotThinking(false);
            }
          }, 1000);
        }
      }
    }
  };

  return (
    <div className="bg-slate-900/40 border border-slate-850 p-6 rounded-3xl flex flex-col h-full gap-5 relative select-none">
      
      {/* Top action header */}
      <div className="flex justify-between items-center bg-slate-950 p-3 rounded-2xl border border-slate-800">
        <button
          onClick={onExit}
          className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-white bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 transition-all cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Orbit
        </button>
        
        <div className="flex items-center gap-2">
          <span className="text-xl">{metadata.emoji}</span>
          <span className="font-bold text-sm bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 font-sans">
            {metadata.name.toUpperCase()}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              setIsVoiceEnabled(!isVoiceEnabled);
              onAddCommentary(`SYSTEM ACCESS: Bot audio narration ${!isVoiceEnabled ? "INITIALIZED" : "MUTED"}.`);
            }}
            className={`flex items-center gap-1 text-xs font-mono rounded-lg px-2.5 py-1.5 border transition-all cursor-pointer ${
              isVoiceEnabled
                ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/15"
                : "text-slate-400 bg-slate-900 border-slate-800 hover:text-white"
            }`}
            title={isVoiceEnabled ? "Mute Commentary" : "Unmute Commentary"}
          >
            {isVoiceEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-400 animate-pulse" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Voice</span>
          </button>

          <button
            onClick={() => setShowRules(!showRules)}
            className="flex items-center gap-1.5 text-xs font-mono text-indigo-400 hover:text-indigo-350 bg-indigo-500/10 rounded-lg px-3 py-1.5 border border-indigo-500/20 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Quick Rules</span><span className="sm:hidden">Rules</span>
          </button>
        </div>
      </div>

      {/* Rules expanded pane */}
      {showRules && (
        <div className="bg-slate-950 p-4 rounded-2xl border border-indigo-500/30 text-xs text-slate-300 font-sans space-y-2 animate-fadeIn relative">
          <h4 className="font-bold text-indigo-400">Rules Guide:</h4>
          <p>{metadata.rules}</p>
          <p className="text-[10px] text-slate-500 italic">Play Mode options include playing offline vs standard smart Bot formulas, or inviting friends via join codes.</p>
        </div>
      )}

      {/* Mode selections */}
      {!onlineRoom && (
        <div className="grid grid-cols-2 gap-3 bg-slate-955 p-1 rounded-xl border border-slate-850">
          <button
            onClick={() => { setPlayMode("vs_bot"); handleReset(); }}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold font-sans transition-all cursor-pointer ${
              playMode === "vs_bot"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Bot className="w-4 h-4" /> VS {botDifficulty.toUpperCase()} BOT AI
          </button>
          <button
            onClick={() => { setPlayMode("local_2p"); handleReset(); }}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold font-sans transition-all cursor-pointer ${
              playMode === "local_2p"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Users className="w-4 h-4" /> LOCAL 2P (PASS)
          </button>
        </div>
      )}

      {/* Arena layout */}
      <div className="flex-1 flex flex-col items-center justify-center min-h-[300px]">
        {winner ? (
          <div className="text-center space-y-4 max-w-sm p-6 bg-slate-950 rounded-2xl border border-indigo-500/30 animate-pulse">
            <span className="text-5xl select-none">🏆</span>
            <h3 className="text-lg font-black text-white tracking-tight uppercase">
              {winner === "draw" ? "Tie Game!" : `${winner === "player1" ? "Player 1" : "Player 2"} wins!`}
            </h3>
            <p className="text-xs text-indigo-300 font-mono italic">{winMessage}</p>
            <button
              onClick={handleReset}
              className="mt-4 bg-indigo-500 hover:bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-bold text-xs select-none cursor-pointer"
            >
              CHALLENGE AGAIN
            </button>
          </div>
        ) : (
          <div className="w-full max-w-[340px] aspect-square flex items-center justify-center">
            {/* --- CHESS BOARD RENDER --- */}
            {gameId === "chess" && (
              <div className="grid grid-cols-8 grid-rows-8 w-full h-full rounded-2xl border-2 border-slate-950 overflow-hidden shadow-2xl">
                {(board.chess || []).map((sq, idx) => {
                  const row = Math.floor(idx / 8);
                  const col = idx % 8;
                  const isBlackSquare = (row + col) % 2 === 1;
                  const isSelected = selectedCell === idx;

                  // Simple pieces render lookup map
                  const pieceSymbols: { [key: string]: string } = {
                    p: "♟", r: "♜", n: "♞", b: "♝", q: "♛", k: "♚"
                  };
                  
                  return (
                    <div
                      key={idx}
                      onClick={() => handleCellClick(row, col, idx)}
                      className={`flex items-center justify-center text-2xl cursor-pointer relative select-none hover:opacity-85 ${
                        isBlackSquare ? "bg-slate-950" : "bg-slate-900 border border-slate-950/20"
                      } ${isSelected ? "ring-2 ring-indigo-500 bg-indigo-500/10 z-10" : ""}`}
                    >
                      {sq.type && (
                        <span
                          className={`select-none transition-transform duration-200 transform hover:scale-105 active:scale-95 ${
                            sq.player === "player1" ? "text-slate-100 drop-shadow-[0_2px_3px_rgba(0,0,0,0.5)]" : "text-indigo-400 drop-shadow-[0_2px_3px_rgba(0,0,0,0.8)]"
                          }`}
                        >
                          {pieceSymbols[sq.type]}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* --- TIC-TAC-TOE BOARD RENDER --- */}
            {gameId === "tictactoe" && (
              <div className="grid grid-cols-3 gap-3 w-full h-full p-2 bg-slate-950 rounded-2xl border border-slate-850 shadow-2xl">
                {(board.tictactoe || Array(9).fill("")).map((cell, idx) => (
                  <div
                    key={idx}
                    onClick={() => handleCellClick(0, 0, idx)}
                    className="bg-slate-900 hover:bg-slate-850 hover:border-slate-700 border border-slate-800 rounded-xl flex items-center justify-center text-4xl font-bold cursor-pointer transition-all active:scale-95 text-center text-white"
                  >
                    {cell === "X" && <span className="text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]">✖</span>}
                    {cell === "O" && <span className="text-indigo-400 drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]">⭕</span>}
                  </div>
                ))}
              </div>
            )}

            {/* --- CONNECT 4 BOARD RENDER --- */}
            {gameId === "connect4" && (
              <div className="grid grid-cols-7 gap-1 w-full p-3 bg-blue-900/30 rounded-2xl border-2 border-indigo-900/50 shadow-2xl flex-col">
                {(board.connect4 || []).map((row, rIdx) =>
                  row.map((cell, cIdx) => (
                    <div
                      key={`${rIdx}-${cIdx}`}
                      onClick={() => handleCellClick(rIdx, cIdx)}
                      className="aspect-square bg-slate-950 rounded-full border border-blue-900/60 flex items-center justify-center cursor-pointer hover:bg-slate-900 transition-all"
                    >
                      {cell === "R" && <div className="w-[85%] h-[85%] rounded-full bg-red-500 shadow-inner"></div>}
                      {cell === "Y" && <div className="w-[85%] h-[85%] rounded-full bg-yellow-400 shadow-inner"></div>}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* --- REVERSI BOARD RENDER --- */}
            {gameId === "reversi" && (
              <div className="grid grid-cols-8 grid-rows-8 w-full h-full rounded-2xl border-2 border-emerald-950 overflow-hidden shadow-2xl bg-emerald-900 p-1 gap-0.5">
                {(board.reversi || []).map((row, rIdx) =>
                  row.map((cell, cIdx) => (
                    <div
                      key={`${rIdx}-${cIdx}`}
                      onClick={() => handleCellClick(rIdx, cIdx)}
                      className="aspect-square bg-emerald-800 hover:bg-emerald-700/80 cursor-pointer flex items-center justify-center border-b border-emerald-950/20"
                    >
                      {cell === "B" && (
                        <div className="w-[80%] h-[80%] rounded-full bg-slate-950 shadow-md"></div>
                      )}
                      {cell === "W" && (
                        <div className="w-[80%] h-[80%] rounded-full bg-slate-100 shadow-md"></div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* --- CHECKERS BOARD RENDER --- */}
            {gameId === "checkers" && (
              <div className="grid grid-cols-8 grid-rows-8 w-full h-full rounded-2xl border border-slate-950 overflow-hidden shadow-2xl">
                {(board.checkers || []).map((row, rIdx) =>
                  row.map((cell, cIdx) => {
                    const isSelected = selectedCell === rIdx * 8 + cIdx;
                    const isBlackGrid = (rIdx + cIdx) % 2 === 1;

                    return (
                      <div
                        key={`${rIdx}-${cIdx}`}
                        onClick={() => handleCellClick(rIdx, cIdx)}
                        className={`aspect-square flex items-center justify-center cursor-pointer relative ${
                          isBlackGrid ? "bg-slate-950" : "bg-slate-900/60"
                        } ${isSelected ? "ring-2 ring-indigo-500 bg-indigo-500/10 z-10" : ""}`}
                      >
                        {cell.player !== "" && (
                          <div
                            className={`w-[75%] h-[75%] rounded-full border shadow-lg flex items-center justify-center transition-transform ${
                              cell.player === "player1"
                                ? "bg-red-600 border-red-700"
                                : "bg-slate-100 border-slate-350"
                            }`}
                          >
                            {cell.type === "king" && (
                              <span className="text-[10px] font-black text-yellow-400 font-mono">K</span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* --- GO BOARD RENDER --- */}
            {gameId === "go" && (
              <div className="grid grid-cols-9 grid-rows-9 w-full h-full bg-[#E5B575] hover:opacity-95 rounded-2xl p-2 gap-1 border-2 border-[#AA773B] relative shadow-2xl">
                {(board.go || []).map((row, rIdx) =>
                  row.map((cell, cIdx) => (
                    <div
                      key={`${rIdx}-${cIdx}`}
                      onClick={() => handleCellClick(rIdx, cIdx)}
                      className="aspect-square flex items-center justify-center relative cursor-pointer"
                    >
                      {/* Grid intersections */}
                      <div className="absolute w-full h-0.5 bg-yellow-900/40 top-1/2 -translate-y-1/2 pointer-events-none"></div>
                      <div className="absolute h-full w-0.5 bg-yellow-900/40 left-1/2 -translate-x-1/2 pointer-events-none"></div>
                      
                      {cell === "B" && (
                        <div className="w-[90%] h-[90%] rounded-full bg-slate-950 shadow-md relative z-10"></div>
                      )}
                      {cell === "W" && (
                        <div className="w-[90%] h-[90%] rounded-full bg-slate-100 shadow-md relative z-10"></div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* --- DETAILED CANVASES/STRLINE PLACERS FOR OTHER UNRESTRICTED GAMES --- */}
            {!["chess", "checkers", "connect4", "reversi", "go", "tictactoe"].includes(gameId) && (
              <button
                onClick={() => handleCellClick(0, 0)}
                className="w-full bg-slate-950 p-6 rounded-2xl border border-indigo-500/20 text-center flex flex-col gap-4 items-center justify-center hover:bg-slate-900 transition-all select-none cursor-pointer"
              >
                <Swords className="w-12 h-12 text-indigo-400 animate-pulse" />
                <div>
                  <p className="text-xs font-bold text-white uppercase font-mono tracking-widest leading-relaxed">
                    Interactive Grid Initiated
                  </p>
                  <p className="text-[10px] text-slate-500 leading-normal mt-1">
                    Click coordinates inside this sector to advance coordinates.
                  </p>
                </div>
                <div className="w-16 h-8 bg-indigo-600 rounded-lg flex items-center justify-center font-bold text-xs select-none">
                  Flick
                </div>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Turn indicator bottom info */}
      {!winner && (
        <div className="flex justify-between items-center bg-slate-950 border border-slate-800 p-3 rounded-2xl shrink-0 font-mono text-[10px]">
          <span className="text-slate-500">
            {playMode === "online" 
              ? `ROLE: ${currentPlayerRole === "player1" ? "WHITE (HOST)" : "BLACK (OPPONENT)"}` 
              : playMode === "vs_bot" 
                ? `PLAY MODE: VS ${botDifficulty.toUpperCase()} BOT` 
                : `PLAY MODE: ${playMode.toUpperCase()}`}
          </span>
          <div className="flex items-center gap-2">
            <span className={`w-1.5 h-1.5 rounded-full ${isBotThinking ? "bg-amber-400 animate-ping" : "bg-indigo-400 animate-pulse"}`}></span>
            <span className="text-indigo-300 font-bold">
              {isBotThinking ? "BOT IS ANALYZING..." : `${turn === "player1" ? "PLAYER 1" : "PLAYER 2"} TURN`}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
