export interface UserProfile {
  uid: string;
  username: string;
  elo: number;
  winRate: number;
  wins: number;
  losses: number;
}

export type GameID =
  | "chess"
  | "checkers"
  | "mills"
  | "carrom"
  | "tictactoe"
  | "go"
  | "tiger"
  | "hockey"
  | "backgammon"
  | "reversi"
  | "connect4"
  | "mancala"
  | "hex";

export interface GameMetadata {
  id: GameID;
  name: string;
  emoji: string;
  description: string;
  difficulty: "Easy" | "Medium" | "Hard" | "Expert";
  rules: string;
}

export interface Move {
  from?: number; // index or tile identifier
  to: number;
  player: "player1" | "player2";
  timestamp: number;
  annotation?: string;
}

export interface CommentaryLog {
  id: string;
  timestamp: string;
  latencyText: string;
  text: string;
  isHint?: boolean;
}

export interface RoomData {
  roomId: string;
  gameId: GameID;
  status: "waiting" | "playing" | "finished";
  hostId: string;
  hostName: string;
  guestId?: string;
  guestName?: string;
  boardState: string; // Serialized state of the board
  turn: "player1" | "player2"; // player1 is host, player2 is guest
  winner?: "player1" | "player2" | "draw" | null;
  updatedAt: number;
}

// Map representing all games in the platform launcher
export const GAMES_LIST: GameMetadata[] = [
  {
    id: "chess",
    name: "Chess",
    emoji: "♟️",
    description: "The ultimate royal match of kings, knights, and tactical checkmate patterns.",
    difficulty: "Expert",
    rules: "Take turns moving pieces (Pawns, Rook, Knight, Bishop, Queen, King). Capture the opponent King to checkmate.",
  },
  {
    id: "go",
    name: "Go (Weiqi)",
    emoji: "⚪",
    description: "Surround territories and capture stones in this 4,000 year old game of space.",
    difficulty: "Expert",
    rules: "Place stones on board line intersections. Capture stones by surrounding their horizontal/vertical lines.",
  },
  {
    id: "checkers",
    name: "Checkers",
    emoji: "🔴",
    description: "Diagonal jumps, promotions, and piece-capturing combat.",
    difficulty: "Medium",
    rules: "Move pieces forward diagonally. Jump over opponent pieces to capture them. Reach the far end to crown as King.",
  },
  {
    id: "mancala",
    name: "Mancala",
    emoji: "⭕",
    description: "Sow seeds, capture pits, and collect treasures in your matching vaults.",
    difficulty: "Medium",
    rules: "Pick up seeds from one of your bowls, sow them one by one counter-clockwise. Capture seeds or obtain extra turns.",
  },
  {
    id: "tiger",
    name: "Tiger Chess",
    emoji: "🐯",
    description: "Asymmetrical hunt! Tigers try to hunt Goats, while Goats block Tigers from moving.",
    difficulty: "Hard",
    rules: "Tiger player starts with 2 tigers and tries to capture 15 goats by jumping over. Goat player blocks tiger paths.",
  },
  {
    id: "hockey",
    name: "Air Hockey",
    emoji: "🧊",
    description: "Fast finger-flick tactical puck shooter. Slide the puck into the opponent's goal.",
    difficulty: "Easy",
    rules: "Click, hold, and pull to flick the striker puck. Launch it past blocks directly into the enemy gate zone.",
  },
  {
    id: "backgammon",
    name: "Backgammon",
    emoji: "🎲",
    description: "Roll dice, race checkers home, and bear off to seal your board superiority.",
    difficulty: "Hard",
    rules: "Roll dice to move checkers. Land on individual opponent checkers to send them to the bar. Bear all off to win.",
  },
  {
    id: "tictactoe",
    name: "Tic-Tac-Toe",
    emoji: "✖️",
    description: "Classic grid matching. Align three of your marks to command the board center.",
    difficulty: "Easy",
    rules: "Take turns placing marks (X or O). First to line up 3 marks horizontally, vertically, or diagonally wins.",
  },
  {
    id: "reversi",
    name: "Reversi",
    emoji: "🌗",
    description: "Flip your opponent's discs to command board dominance on a grid of traps.",
    difficulty: "Hard",
    rules: "Place a disc to bracket opponent's pieces horizontally, vertically, or diagonally, flipping them to your color.",
  },
  {
    id: "connect4",
    name: "Connect Four",
    emoji: "🟡",
    description: "Drop discs dynamically into columns to align 4 consecutive values.",
    difficulty: "Easy",
    rules: "Drop coins into columns. The coin falls to the lowest available row. Connect 4 coins of your color to win.",
  },
  {
    id: "mills",
    name: "Mills (9-Men)",
    emoji: "🪜",
    description: "Nine Men's Morris. Form mills of three pieces to remove opponent pieces from the layout.",
    difficulty: "Hard",
    rules: "Place and move pieces on intersections. Aligning 3 pieces forms a 'mill', allowing you to capture one enemy piece.",
  },
  {
    id: "carrom",
    name: "Carrom Board",
    emoji: "🏓",
    description: "Flick the striker to send coins into corner pockets in this classic Indian board game.",
    difficulty: "Medium",
    rules: "Flick your striker coin at white or black counters. Successfully pocket counters in corner slots to score.",
  },
  {
    id: "hex",
    name: "Hex Board",
    emoji: "⬡",
    description: "Link opposing sides of a hexagonal hive matrix with an unbroken chain of stones.",
    difficulty: "Expert",
    rules: "Place pieces of your color on hexagons. Connect your two outer boundary sides together before your opponent does.",
  }
];
