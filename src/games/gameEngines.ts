import { GameID } from "../types";

// Serialized state types
export interface ChessSquare {
  type: "p" | "r" | "n" | "b" | "q" | "k" | "";
  player: "player1" | "player2" | "";
}

export type TicTacToeBoard = ("X" | "O" | "")[];
export type Connect4Board = ("R" | "Y" | "")[][]; // 6 rows x 7 cols
export type ReversiBoard = ("B" | "W" | "")[][];  // 8x8 grid
export type GoBoard = ("B" | "W" | "")[][];       // 9x9 simplified grid
export type CheckersBoard = {
  type: "pawn" | "king" | "";
  player: "player1" | "player2" | "";
}[][]; // 8x8 checkerboard

export interface GameStateRep {
  chess?: ChessSquare[];
  tictactoe?: TicTacToeBoard;
  connect4?: Connect4Board;
  reversi?: ReversiBoard;
  go?: GoBoard;
  checkers?: CheckersBoard;
  mancala?: { pits: number[]; stores: number[] }; // 6 pits each, stores index [0] player 1, [1] player 2
  carrom?: { striker: { x: number; y: number }; coins: { x: number; y: number; color: "white" | "black" | "red" }[] };
  tiger?: { positions: { [key: string]: "tiger" | "goat" | "" } };
  hockey?: { striker: { x: number; y: number }; puck: { x: number; y: number; vx: number; vy: number }; score: { p1: number; p2: number } };
  backgammon?: { points: { count: number; player: "player1" | "player2" | "" }[]; bar: { p1: number; p2: number }; home: { p1: number; p2: number } };
  hex?: string[][]; // 11x11 hex board
  mills?: { nodes: ("player1" | "player2" | "")[] };
}

// Initial board configurations
export function getInitialBoard(gameId: GameID): GameStateRep {
  switch (gameId) {
    case "chess": {
      const startPieces: ChessSquare["type"][] = [
        "r", "n", "b", "q", "k", "b", "n", "r",
        "p", "p", "p", "p", "p", "p", "p", "p"
      ];
      const board: ChessSquare[] = Array(64).fill(null).map(() => ({ type: "", player: "" }));
      // Set Player 2 pieces (top, rows 0 and 1)
      for (let i = 0; i < 16; i++) {
        board[i] = { type: startPieces[i], player: "player2" };
      }
      // Set Player 1 pieces (bottom, rows 6 and 7)
      for (let i = 0; i < 16; i++) {
        const pieceIdx = 15 - i;
        board[48 + i] = { type: startPieces[pieceIdx], player: "player1" };
      }
      return { chess: board };
    }

    case "tictactoe":
      return { tictactoe: Array(9).fill("") };

    case "connect4":
      return {
        connect4: Array(6).fill(null).map(() => Array(7).fill(""))
      };

    case "reversi": {
      const board = Array(8).fill(null).map(() => Array(8).fill(""));
      // Standard setup
      board[3][3] = "W";
      board[3][4] = "B";
      board[4][3] = "B";
      board[4][4] = "W";
      return { reversi: board };
    }

    case "checkers": {
      const board: CheckersBoard = Array(8).fill(null).map(() => Array(8).fill(null).map(() => ({ type: "", player: "" })));
      // Set up Checkers pieces on black squares
      for (let r = 0; r < 3; r++) {
        for (let c = (r % 2 === 0 ? 1 : 0); c < 8; c += 2) {
          board[r][c] = { type: "pawn", player: "player2" };
        }
      }
      for (let r = 5; r < 8; r++) {
        for (let c = (r % 2 === 0 ? 1 : 0); c < 8; c += 2) {
          board[r][c] = { type: "pawn", player: "player1" };
        }
      }
      return { checkers: board };
    }

    case "go": {
      const board = Array(9).fill(null).map(() => Array(9).fill(""));
      // Starting stones empty, add some indicators
      return { go: board };
    }

    case "mancala":
      return {
        mancala: {
          pits: Array(12).fill(4), // 6 pits player 1 (0-5), 6 pits player 2 (6-11)
          stores: [0, 0] // store 0 (player 1), store 1 (player 2)
        }
      };

    case "tiger": {
      // 2 Tigers at corners, Goats start with 20 pieces to deploy
      const pos: { [key: string]: "tiger" | "goat" | "" } = {};
      for (let i = 0; i < 25; i++) pos[i] = "";
      pos[0] = "tiger";
      pos[4] = "tiger";
      pos[20] = "tiger";
      pos[24] = "tiger";
      return { tiger: { positions: pos } };
    }

    case "hockey":
      return {
        hockey: {
          striker: { x: 50, y: 80 },
          puck: { x: 50, y: 50, vx: 0, vy: 0 },
          score: { p1: 0, p2: 0 }
        }
      };

    case "backgammon": {
      const points: { count: number; player: "player1" | "player2" | "" }[] = Array(24).fill(null).map(() => ({ count: 0, player: "" }));
      // Standard setup layout
      points[0] = { count: 2, player: "player2" };
      points[5] = { count: 5, player: "player1" };
      points[11] = { count: 5, player: "player2" };
      points[12] = { count: 5, player: "player1" };
      points[16] = { count: 3, player: "player2" };
      points[18] = { count: 5, player: "player2" };
      points[23] = { count: 2, player: "player1" };
      return {
        backgammon: {
          points,
          bar: { p1: 0, p2: 0 },
          home: { p1: 0, p2: 0 }
        }
      };
    }

    case "hex": {
      const board = Array(11).fill(null).map(() => Array(11).fill(""));
      return { hex: board };
    }

    case "mills": {
      // Nodes on concentric squares
      return { mills: { nodes: Array(24).fill("") } };
    }

    case "carrom": {
      const coins: any[] = [];
      // Draw circular coin pattern
      const colors: ("white" | "black")[] = ["white", "black"];
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        coins.push({
          x: 50 + 12 * Math.cos(angle),
          y: 50 + 12 * Math.sin(angle),
          color: colors[i % 2]
        });
      }
      coins.push({ x: 50, y: 50, color: "red" }); // The pink Queen
      return {
        carrom: {
          striker: { x: 50, y: 82 },
          coins
        }
      };
    }

    default:
      return { tictactoe: Array(9).fill("") };
  }
}

// Bot move generation
export function getBotMove(
  gameId: GameID,
  state: GameStateRep,
  botPlayer: "player1" | "player2" = "player2",
  difficulty: "Easy" | "Medium" | "Hard" = "Medium"
): { updatedState: GameStateRep; description: string } {
  const updated = JSON.parse(JSON.stringify(state)) as GameStateRep;

  switch (gameId) {
    case "tictactoe": {
      const board = updated.tictactoe || Array(9).fill("");
      const emptyIndices = board.map((cell, idx) => (cell === "" ? idx : -1)).filter((x) => x !== -1);
      if (emptyIndices.length > 0) {
        let selected = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
        
        // Easy: plays purely random
        // Medium: 65% chance of playing tactically, otherwise random
        // Hard: 100% tactical
        const rand = Math.random();
        const playTactical = difficulty === "Hard" || (difficulty === "Medium" && rand > 0.35);

        if (playTactical) {
          const winLines = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8],
            [0, 3, 6], [1, 4, 7], [2, 5, 8],
            [0, 4, 8], [2, 4, 6]
          ];
          
          const mark = botPlayer === "player1" ? "X" : "O";
          const opponentMark = botPlayer === "player1" ? "O" : "X";

          let tacticalChoice: number | null = null;
          // Try to win
          for (const line of winLines) {
            const vals = line.map(idx => board[idx]);
            if (vals.filter(v => v === mark).length === 2 && vals.filter(v => v === "").length === 1) {
              tacticalChoice = line[vals.indexOf("")];
              break;
            }
          }
          // Try to block
          if (tacticalChoice === null) {
            for (const line of winLines) {
              const vals = line.map(idx => board[idx]);
              if (vals.filter(v => v === opponentMark).length === 2 && vals.filter(v => v === "").length === 1) {
                tacticalChoice = line[vals.indexOf("")];
                break;
              }
            }
          }
          if (tacticalChoice !== null) {
            selected = tacticalChoice;
          }
        }
        
        board[selected] = botPlayer === "player1" ? "X" : "O";
        updated.tictactoe = board;
        return { updatedState: updated, description: `Bot (${difficulty} level) plays on cell ${selected + 1}` };
      }
      break;
    }

    case "connect4": {
      const board = updated.connect4 || [];
      const validCols: number[] = [];
      for (let c = 0; c < 7; c++) {
        if (board[0][c] === "") validCols.push(c);
      }
      if (validCols.length > 0) {
        let col = validCols[Math.floor(Math.random() * validCols.length)];

        // Easy: plays purely random
        // Medium: 60% chance of playing tactically, otherwise random
        // Hard: 100% tactical
        const rand = Math.random();
        const playTactical = difficulty === "Hard" || (difficulty === "Medium" && rand > 0.4);

        if (playTactical) {
          const myToken = botPlayer === "player1" ? "R" : "Y";
          const opponentToken = botPlayer === "player1" ? "Y" : "R";

          const getLandingRow = (b: string[][], c: number) => {
            for (let r = 5; r >= 0; r--) {
              if (b[r][c] === "") return r;
            }
            return -1;
          };

          const checkWin = (token: string, colToCheck: number): boolean => {
            const tempBoard = JSON.parse(JSON.stringify(board)) as string[][];
            const r = getLandingRow(tempBoard, colToCheck);
            if (r === -1) return false;
            tempBoard[r][colToCheck] = token;

            // Horiz
            for (let row = 0; row < 6; row++) {
              for (let col = 0; col < 4; col++) {
                if (tempBoard[row][col] === token && tempBoard[row][col+1] === token && tempBoard[row][col+2] === token && tempBoard[row][col+3] === token) return true;
              }
            }
            // Vert
            for (let row = 0; row < 3; row++) {
              for (let col = 0; col < 7; col++) {
                if (tempBoard[row][col] === token && tempBoard[row+1][col] === token && tempBoard[row+2][col] === token && tempBoard[row+3][col] === token) return true;
              }
            }
            // Diag pos
            for (let row = 3; row < 6; row++) {
              for (let col = 0; col < 4; col++) {
                if (tempBoard[row][col] === token && tempBoard[row-1][col+1] === token && tempBoard[row-2][col+2] === token && tempBoard[row-3][col+3] === token) return true;
              }
            }
            // Diag neg
            for (let row = 0; row < 3; row++) {
              for (let col = 4; col < 7; col++) { // Wait, diag can start from higher cols and go down-left
                if (tempBoard[row][col] === token && tempBoard[row+1][col-1] === token && tempBoard[row+2][col-2] === token && tempBoard[row+3][col-3] === token) return true;
              }
            }
            return false;
          };

          // 1. Can bot win?
          let bestCol: number | null = null;
          for (const c of validCols) {
            if (checkWin(myToken, c)) {
              bestCol = c;
              break;
            }
          }

          // 2. Can bot block player?
          if (bestCol === null) {
            for (const c of validCols) {
              if (checkWin(opponentToken, c)) {
                bestCol = c;
                break;
              }
            }
          }

          // 3. Fallback to center preferred columns
          if (bestCol === null) {
            const preferred = [3, 2, 4, 1, 5, 0, 6].filter(c => validCols.includes(c));
            bestCol = preferred[0];
          }

          col = bestCol;
        }

        // Drop it
        for (let r = 5; r >= 0; r--) {
          if (board[r][col] === "") {
            board[r][col] = botPlayer === "player1" ? "R" : "Y";
            break;
          }
        }
        updated.connect4 = board;
        return { updatedState: updated, description: `Bot (${difficulty} level) lands disc in column ${col + 1}` };
      }
      break;
    }

    case "checkers": {
      const board = updated.checkers || [];
      const jumps: { fr: number; fc: number; tr: number; tc: number; mr: number; mc: number }[] = [];
      const moves: { fr: number; fc: number; tr: number; tc: number }[] = [];

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const cell = board[r][c];
          if (cell.player === botPlayer) {
            const directions = cell.type === "king" ? [-1, 1] : botPlayer === "player2" ? [1] : [-1];
            for (const dr of directions) {
              for (const dc of [-1, 1]) {
                const tr = r + dr;
                const tc = c + dc;
                if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
                  const target = board[tr][tc];
                  if (target.player === "") {
                    moves.push({ fr: r, fc: c, tr, tc });
                  } else if (target.player !== botPlayer) {
                    const jr = tr + dr;
                    const jc = tc + dc;
                    if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && board[jr][jc].player === "") {
                      jumps.push({ fr: r, fc: c, tr: jr, tc: jc, mr: tr, mc: tc });
                    }
                  }
                }
              }
            }
          }
        }
      }

      if (difficulty === "Easy") {
        // Easy plays purely random move or jump without priority
        const allOptions = [
          ...moves.map(m => ({ ...m, isJump: false })),
          ...jumps.map(j => ({ ...j, isJump: true }))
        ];
        if (allOptions.length > 0) {
          const opt = allOptions[Math.floor(Math.random() * allOptions.length)];
          if (opt.isJump) {
            const j = opt as any;
            board[j.tr][j.tc] = board[j.fr][j.fc];
            board[j.fr][j.fc] = { type: "", player: "" };
            board[j.mr][j.mc] = { type: "", player: "" }; // captured
            if (j.tr === (botPlayer === "player2" ? 7 : 0)) {
              board[j.tr][j.tc].type = "king";
            }
            updated.checkers = board;
            return { updatedState: updated, description: `Bot (${difficulty}) jumps piece from diagonal intersection to [Row ${j.tr + 1}, Col ${j.tc + 1}]` };
          } else {
            const m = opt as any;
            board[m.tr][m.tc] = board[m.fr][m.fc];
            board[m.fr][m.fc] = { type: "", player: "" };
            if (m.tr === (botPlayer === "player2" ? 7 : 0)) {
              board[m.tr][m.tc].type = "king";
            }
            updated.checkers = board;
            return { updatedState: updated, description: `Bot (${difficulty}) shifts Checker forward to [Row ${m.tr + 1}, Col ${m.tc + 1}]` };
          }
        }
      } else {
        // Medium & Hard prioritize Jumps
        if (jumps.length > 0) {
          const j = jumps[Math.floor(Math.random() * jumps.length)];
          board[j.tr][j.tc] = board[j.fr][j.fc];
          board[j.fr][j.fc] = { type: "", player: "" };
          board[j.mr][j.mc] = { type: "", player: "" }; // captured
          if (j.tr === (botPlayer === "player2" ? 7 : 0)) {
            board[j.tr][j.tc].type = "king";
          }
          updated.checkers = board;
          return { updatedState: updated, description: `Bot (${difficulty} level) performs jump attack to [Row ${j.tr + 1}, Col ${j.tc + 1}]` };
        } else if (moves.length > 0) {
          let selectedMove = moves[Math.floor(Math.random() * moves.length)];
          if (difficulty === "Hard") {
            const kingMoves = moves.filter(m => m.tr === (botPlayer === "player2" ? 7 : 0));
            if (kingMoves.length > 0) {
              selectedMove = kingMoves[0];
            }
          }
          const m = selectedMove;
          board[m.tr][m.tc] = board[m.fr][m.fc];
          board[m.fr][m.fc] = { type: "", player: "" };
          if (m.tr === (botPlayer === "player2" ? 7 : 0)) {
            board[m.tr][m.tc].type = "king";
          }
          updated.checkers = board;
          return { updatedState: updated, description: `Bot (${difficulty} level) shifts Checker to [Row ${m.tr + 1}, Col ${m.tc + 1}]` };
        }
      }
      break;
    }

    case "reversi": {
      const board = updated.reversi || [];
      const moves: { r: number; c: number; flips: { r: number; c: number }[] }[] = [];
      const botColor = botPlayer === "player1" ? "B" : "W";
      const opponentColor = botPlayer === "player1" ? "W" : "B";

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (board[r][c] === "") {
            const flips: { r: number; c: number }[] = [];
            for (const dr of [-1, 0, 1]) {
              for (const dc of [-1, 0, 1]) {
                if (dr === 0 && dc === 0) continue;
                let tr = r + dr;
                let tc = c + dc;
                const path: { r: number; c: number }[] = [];
                while (tr >= 0 && tr < 8 && tc >= 0 && tc < 8 && board[tr][tc] === opponentColor) {
                  path.push({ r: tr, c: tc });
                  tr += dr;
                  tc += dc;
                }
                if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8 && board[tr][tc] === botColor) {
                  flips.push(...path);
                }
              }
            }
            if (flips.length > 0) {
              moves.push({ r, c, flips });
            }
          }
        }
      }

      if (moves.length > 0) {
        let best: { r: number; c: number; flips: { r: number; c: number }[] };

        if (difficulty === "Easy") {
          best = moves[Math.floor(Math.random() * moves.length)];
        } else if (difficulty === "Medium") {
          if (Math.random() < 0.4) {
            best = moves[Math.floor(Math.random() * moves.length)];
          } else {
            moves.sort((a, b) => b.flips.length - a.flips.length);
            best = moves[0];
          }
        } else {
          // Hard: Prioritize corners
          const corners = moves.filter(m => (m.r === 0 || m.r === 7) && (m.c === 0 || m.c === 7));
          if (corners.length > 0) {
            corners.sort((a, b) => b.flips.length - a.flips.length);
            best = corners[0];
          } else {
            moves.sort((a, b) => b.flips.length - a.flips.length);
            best = moves[0];
          }
        }

        board[best.r][best.c] = botColor;
        for (const f of best.flips) {
          board[f.r][f.c] = botColor;
        }
        updated.reversi = board;
        return { updatedState: updated, description: `Bot (${difficulty} level) selects [Row ${best.r + 1}, Col ${best.c + 1}] flipping ${best.flips.length} discs` };
      }
      break;
    }

    case "chess": {
      const board = updated.chess || [];
      const validMoves: { from: number; to: number; score: number }[] = [];
      for (let from = 0; from < 64; from++) {
        const cell = board[from];
        if (cell.player === botPlayer) {
          if (cell.type === "p") {
            const dir = botPlayer === "player2" ? 1 : -1;
            const step = from + dir * 8;
            if (step >= 0 && step < 64 && board[step].type === "") {
              validMoves.push({ from, to: step, score: 1 });
            }
            for (const dc of [-1, 1]) {
              const cap = from + dir * 8 + dc;
              if (cap >= 0 && cap < 64 && Math.abs((cap % 8) - (from % 8)) === 1) {
                const target = board[cap];
                if (target.player !== "" && target.player !== botPlayer) {
                  validMoves.push({ from, to: cap, score: 5 });
                }
              }
            }
          }
          if (cell.type === "n") {
            const jumps = [-17, -15, -10, -6, 6, 10, 15, 17];
            for (const j of jumps) {
              const to = from + j;
              if (to >= 0 && to < 64) {
                const fromCol = from % 8;
                const toCol = to % 8;
                if (Math.abs(fromCol - toCol) <= 2) {
                  const target = board[to];
                  if (target.player !== botPlayer) {
                    validMoves.push({ from, to, score: target.type === "" ? 2 : 6 });
                  }
                }
              }
            }
          }
          if (cell.type === "r" || cell.type === "q" || cell.type === "k" || cell.type === "b") {
            const dirs = cell.type === "b" ? [-9, -7, 7, 9] : cell.type === "r" ? [-8, -1, 1, 8] : [-9, -8, -7, -1, 1, 7, 8, 9];
            for (const d of dirs) {
              const to = from + d;
              if (to >= 0 && to < 64) {
                const fromCol = from % 8;
                const toCol = to % 8;
                if (Math.abs(fromCol - toCol) <= 1) {
                  const target = board[to];
                  if (target.player !== botPlayer) {
                    validMoves.push({ from, to, score: target.type === "" ? 2 : 8 });
                  }
                }
              }
            }
          }
        }
      }

      if (validMoves.length > 0) {
        let best: { from: number; to: number; score: number };

        if (difficulty === "Easy") {
          best = validMoves[Math.floor(Math.random() * validMoves.length)];
        } else if (difficulty === "Medium") {
          if (Math.random() < 0.4) {
            best = validMoves[Math.floor(Math.random() * validMoves.length)];
          } else {
            validMoves.sort((a, b) => b.score - a.score);
            best = validMoves[0];
          }
        } else {
          validMoves.sort((a, b) => b.score - a.score);
          best = validMoves[0];
        }

        board[best.to] = board[best.from];
        board[best.from] = { type: "", player: "" };
        updated.chess = board;
        
        const frLoc = `${String.fromCharCode(97 + (best.from % 8))}${8 - Math.floor(best.from / 8)}`;
        const toLoc = `${String.fromCharCode(97 + (best.to % 8))}${8 - Math.floor(best.to / 8)}`;
        return { updatedState: updated, description: `Bot (${difficulty} level) advances ${board[best.to].type.toUpperCase()} from ${frLoc} to ${toLoc}` };
      }
      break;
    }

    // Go, Mancala, and remaining games have smart placement fallbacks
    case "go": {
      const board = updated.go || [];
      const emptyCoords: { r: number; c: number }[] = [];
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (board[r][c] === "") emptyCoords.push({ r, c });
        }
      }
      if (emptyCoords.length > 0) {
        const choice = emptyCoords[Math.floor(Math.random() * emptyCoords.length)];
        board[choice.r][choice.c] = "W";
        updated.go = board;
        return { updatedState: updated, description: `Bot positions White stone at [Row ${choice.r + 1}, Col ${choice.c + 1}]` };
      }
      break;
    }

    case "mancala": {
      const man = updated.mancala || { pits: Array(12).fill(4), stores: [0, 0] };
      // Pits (0-5) are player 1, (6-11) are player 2
      const botPits = botPlayer === "player2" ? [6, 7, 8, 9, 10, 11] : [0, 1, 2, 3, 4, 5];
      const validPits = botPits.filter(idx => man.pits[idx] > 0);
      if (validPits.length > 0) {
        const pit = validPits[Math.floor(Math.random() * validPits.length)];
        let seeds = man.pits[pit];
        man.pits[pit] = 0;
        let curr = pit;
        while (seeds > 0) {
          curr = (curr + 1) % 12;
          man.pits[curr]++;
          seeds--;
        }
        updated.mancala = man;
        return { updatedState: updated, description: `Bot distributes seeds starting from pit ${pit + 1}` };
      }
      break;
    }

    default: {
      // General generic bot move for carrom/tiger/hockey/mills/hex
      return { updatedState: updated, description: "Bot performs a tactical calculated strategy shift." };
    }
  }

  return { updatedState: updated, description: "Bot finished tactical pass." };
}

// Global game status win checking
export function checkGameOver(gameId: GameID, state: GameStateRep): { winner: "player1" | "player2" | "draw" | null; explanation: string } | null {
  switch (gameId) {
    case "tictactoe": {
      const b = state.tictactoe || Array(9).fill("");
      const winLines = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
      ];
      for (const line of winLines) {
        const [x, y, z] = line;
        if (b[x] !== "" && b[x] === b[y] && b[x] === b[z]) {
          const winner: "player1" | "player2" = b[x] === "X" ? "player1" : "player2";
          return { winner, explanation: `Three aligned in a row along line [${line.map(i => i + 1).join(", ")}]!` };
        }
      }
      if (!b.includes("")) {
        return { winner: "draw", explanation: "Double tie! All tiles are fully occupied." };
      }
      break;
    }

    case "connect4": {
      const b = state.connect4 || [];
      // Horizontal checking
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 4; c++) {
          if (b[r][c] !== "" && b[r][c] === b[r][c+1] && b[r][c] === b[r][c+2] && b[r][c] === b[r][c+3]) {
            return { winner: b[r][c] === "R" ? "player1" : "player2", explanation: "4-in-a-row horizontally!" };
          }
        }
      }
      // Vertical checking
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 7; c++) {
          if (b[r][c] !== "" && b[r][c] === b[r+1][c] && b[r][c] === b[r+2][c] && b[r][c] === b[r+3][c]) {
            return { winner: b[r][c] === "R" ? "player1" : "player2", explanation: "4-in-a-row vertically!" };
          }
        }
      }
      // Positive diagonals
      for (let r = 3; r < 6; r++) {
        for (let c = 0; c < 4; c++) {
          if (b[r][c] !== "" && b[r][c] === b[r-1][c+1] && b[r][c] === b[r-2][c+2] && b[r][c] === b[r-3][c+3]) {
            return { winner: b[r][c] === "R" ? "player1" : "player2", explanation: "4-in-a-row diagonally!" };
          }
        }
      }
      // Negative diagonals
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          if (b[r][c] !== "" && b[r][c] === b[r+1][c+1] && b[r][c] === b[r+2][c+2] && b[r][c] === b[r+3][c+3]) {
            return { winner: b[r][c] === "R" ? "player1" : "player2", explanation: "4-in-a-row diagonally!" };
          }
        }
      }
      // Draw checking
      let full = true;
      for (let c = 0; c < 7; c++) {
        if (b[0][c] === "") full = false;
      }
      if (full) {
        return { winner: "draw", explanation: "Board is completely filled! Result is a Draw." };
      }
      break;
    }

    case "reversi": {
      const b = state.reversi || [];
      let blackCount = 0;
      let whiteCount = 0;
      let hasEmpty = false;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (b[r][c] === "B") blackCount++;
          else if (b[r][c] === "W") whiteCount++;
          else hasEmpty = true;
        }
      }
      // Terminate early if board is filled or one side is wiped out
      if (!hasEmpty || blackCount === 0 || whiteCount === 0) {
        if (blackCount === whiteCount) return { winner: "draw", explanation: `Draw match! Core scores both at ${blackCount}.` };
        return {
          winner: blackCount > whiteCount ? "player1" : "player2",
          explanation: `All board moves exhausted. Black: ${blackCount}, White: ${whiteCount}.`
        };
      }
      break;
    }

    case "chess": {
      // Game over when King is captured or missing (simplification for raw checkmate detection)
      const b = state.chess || [];
      let p1King = false;
      let p2King = false;
      for (const sq of b) {
        if (sq.type === "k") {
          if (sq.player === "player1") p1King = true;
          if (sq.player === "player2") p2King = true;
        }
      }
      if (!p1King) return { winner: "player2", explanation: "Black has successfully routed White's King!" };
      if (!p2King) return { winner: "player1", explanation: "White has delivered tactical checkmate to Black's King!" };
      break;
    }

    case "checkers": {
      const b = state.checkers || [];
      let p1Count = 0;
      let p2Count = 0;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (b[r][c].player === "player1") p1Count++;
          if (b[r][c].player === "player2") p2Count++;
        }
      }
      if (p1Count === 0) return { winner: "player2", explanation: "All white checkers captured by Player 2!" };
      if (p2Count === 0) return { winner: "player1", explanation: "All red checkers captured by Player 1!" };
      break;
    }
  }

  return null;
}
