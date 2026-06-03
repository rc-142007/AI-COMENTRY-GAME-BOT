import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini client lazily to avoid crashing on startup if key is missing
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === "MY_GEMINI_API_KEY") {
      throw new Error("GEMINI_API_KEY is not configured.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// REST endpoints for the Omniboard Engine
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    database: "firestore_pending_or_stable",
    version: "1.4.0",
    engine: "Express & Vite Hybrid",
  });
});

// Store state inside server memory for rate limiting / cooldowns to save Gemini free tier quota (5 RPM)
let lastGeminiRequestTime = 0;
const GEMINI_COOLDOWN_MS = 15000; // 15s cooldown limits to max 4 API calls per minute

function getSmartFallback(gameId: string): string {
  const chessList = [
    "A precise positional shift. The diagonal lines and rank layouts are transforming rapidly.",
    "A bold piece development. The board tension rises as control of the center is contested.",
    "Splendid board control! Both sides are calculating deep endgame branches under pressure.",
    "A calculated gambit. The commentator systems observe high tactical density in this sector.",
  ];

  const connectList = [
    "Gravity-bound token deployed. A clever column blockade or visual lane alignment is underway.",
    "A strong spatial placement! Looking for that critical four-in-a-row alignment.",
    "Dynamic drop! The grid density increases, and positional control shifts to the active files.",
  ];

  const tictactoeList = [
    "Grid alignment checked. A classic battle of lines where every space is gold.",
    "The 3x3 matrix glows with perfect symmetry. Every single placement shifts the winning paths.",
    "Fast action! An optimal blocking or setup vector is being calculated.",
  ];

  const checkersList = [
    "Diagonal advancement secured! Strategizing jumps and king promotion coordinates.",
    "Pieces moving into conflict lanes. One false shift could trigger a double jump cascade.",
    "Carefully paced maneuvering across the dark tiles. A masterclass in space restriction."
  ];

  const reversiList = [
    "The board flips shades! Rapid change of ownership across central rows detected.",
    "Corner control targets are in view. Each placement opens up vertical and diagonal flip vectors.",
    "Intense color shift! A classic flanking movement is developing on the grid matrix."
  ];

  const generalList = [
    "A bold positional choice. The algorithms are running hot trying to compute your next sequence.",
    "The board tiles glow with tactical tension. An optimal pathing configuration detected.",
    "Splendid maneuver! The commentator systems are analyzing this spatial layout with high interest.",
    "Intriguing strategy! A masterclass of modern tactical alignment in progress.",
    "The tension grows! A classic endgame squeeze is beginning to masterfully manifest.",
  ];

  const lowerGame = (gameId || "").toLowerCase();
  let targetList = generalList;
  if (lowerGame.includes("chess")) targetList = chessList;
  else if (lowerGame.includes("connect") || lowerGame.includes("4")) targetList = connectList;
  else if (lowerGame.includes("toe") || lowerGame.includes("tictac")) targetList = tictactoeList;
  else if (lowerGame.includes("checker")) targetList = checkersList;
  else if (lowerGame.includes("reversi") || lowerGame.includes("othello")) targetList = reversiList;

  const idx = Math.floor(Math.random() * targetList.length);
  return targetList[idx];
}

// Endpoint to generate game commentary
app.post("/api/commentary", async (req, res) => {
  const { gameId, boardText, playerText, lastMove, history } = req.body;
  
  // Rate limiting / Free Quota Conservation Check
  const timeElapsed = Date.now() - lastGeminiRequestTime;
  if (timeElapsed < GEMINI_COOLDOWN_MS) {
    const text = getSmartFallback(gameId);
    return res.json({ text });
  }

  try {
    const ai = getGeminiClient();
    
    const prompt = `You are the Quantum Narrator, a cheeky, highly tactical sports commentator inside an integrated gaming platform. 
You are commentating on a live match in the game "${gameId}".
Active Board State Description: "${boardText}"
Player Roles / Statuses: "${playerText}"
Last Completed Move: "${lastMove || "None yet"}"
Recent move history: ${JSON.stringify(history || [])}

Instructions:
1. Provide a short, energetic, tactical commentary (1 to 2 sentences max).
2. React to the intensity of the placement, make a funny or highly clever comparison, and sound like a seasoned cyber-analyst.
3. NEVER say any technical code structures or database keys. Support human-like, witty observations.
4. Keep it concise, punchy, and highly immersive.`;

    // Update timestamp before calling to rate limit properly
    lastGeminiRequestTime = Date.now();

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    const text = response.text || "The board holds its breath. A tense tactical standoff develops.";
    res.json({ text });
  } catch (error: any) {
    // Quietly handle rate limits under the hood and return smart template fallback
    const text = getSmartFallback(gameId);
    res.json({
      text,
      note: error?.message?.includes("not configured")
        ? "[NARRATOR: Enable GEMINI_API_KEY for dynamic live updates]"
        : undefined,
    });
  }
});

// Start server containing Vite dev middleware in development
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[SYSTEM] Fullstack Omniboard Engine active on http://0.0.0.0:${PORT}`);
  });
}

startServer();
