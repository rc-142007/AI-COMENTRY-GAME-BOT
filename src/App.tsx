import { useState, useEffect } from "react";
import { GameID, UserProfile, CommentaryLog, RoomData, GAMES_LIST } from "./types";
import { getInitialBoard, GameStateRep } from "./games/gameEngines";
import { tryInitializeFirebase, FirebaseBundle } from "./lib/firebase";
import Header from "./components/Header";
import PerformanceMatrix from "./components/PerformanceMatrix";
import RadialLauncher from "./components/RadialLauncher";
import GameBoard from "./components/GameBoard";
import QuantumNarrator from "./components/QuantumNarrator";
import MultiplayerNexus from "./components/MultiplayerNexus";
import { LogIn, LogOut, Gamepad2, Trophy, Bot, Sparkles, Cpu, Zap, Key } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  doc,
  setDoc,
  getDoc,
  getDocFromServer,
  updateDoc,
  onSnapshot,
  Firestore,
  onSnapshotsInSync
} from "firebase/firestore";
import {
  Auth,
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signOut
} from "firebase/auth";

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null, currentUser: FirebaseUser | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo: currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error("Firestore Error context logged:", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export default function App() {
  // Static context and initialization
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    const cached = localStorage.getItem("omniboard_profile");
    if (cached) {
      try { return JSON.parse(cached); } catch (e) {}
    }
    return {
      uid: "local_" + Math.random().toString(36).substring(2, 9),
      username: "Grandmaster_77",
      elo: 2140,
      winRate: 68.4,
      wins: 13,
      losses: 6
    };
  });

  const [hasEntered, setHasEntered] = useState<boolean>(false);
  const [guestNameInput, setGuestNameInput] = useState<string>(() => {
    const cached = localStorage.getItem("omniboard_profile");
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (parsed.username) return parsed.username;
      } catch (e) {}
    }
    return "Grandmaster_77";
  });

  const [matchHistory, setMatchHistory] = useState<{ opponent: string; result: "VICTORY" | "DEFEAT"; game: string; time: string }[]>(() => {
    const cached = localStorage.getItem("omniboard_history");
    if (cached) {
      try { return JSON.parse(cached); } catch (e) {}
    }
    return [
      { opponent: "VS Stockfish-12", result: "VICTORY", game: "Chess", time: "Just now" },
      { opponent: "VS AlphaGo-Zero", result: "DEFEAT", game: "Go (Weiqi)", time: "1 hour ago" },
      { opponent: "VS ConnectPro", result: "VICTORY", game: "Connect Four", time: "Yesterday" }
    ];
  });

  const [commentaryLogs, setCommentaryLogs] = useState<CommentaryLog[]>([
    { id: "1", timestamp: "0.4s", latencyText: "[0.4s]", text: "Grandmaster_77 has connected to the multi-game launch grid." },
    { id: "2", timestamp: "1.2s", latencyText: "[1.2s]", text: "Quantum commentary servers established. Launch an orbital game, or invite an opponent into a synchronized lobby room." }
  ]);

  // Selected game tracking
  const [selectedGameId, setSelectedGameId] = useState<GameID | null>(null);

  // Voice/Mute commentary bot setting
  const [isVoiceEnabled, setIsVoiceEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem("omniboard_voice_enabled");
    return saved !== null ? saved === "true" : true;
  });

  useEffect(() => {
    localStorage.setItem("omniboard_voice_enabled", String(isVoiceEnabled));
  }, [isVoiceEnabled]);

  // Bot difficulty for solo match bot AI
  const [botDifficulty, setBotDifficulty] = useState<"Easy" | "Medium" | "Hard">("Medium");

  // Sidebar tab selection view: "local" bot training vs "online" matchmaking room portal
  const [sidebarTab, setSidebarTab] = useState<"local" | "online">("local");
  // Highlight of which game engine to host in the online creator
  const [lobbyGameId, setLobbyGameId] = useState<GameID>("chess");
  // Multi-digit code indicator entered by player
  const [jointCode, setJointCode] = useState<string>("");

  // Firebase Cloud database syncing state
  const [firestore, setFirestore] = useState<Firestore | null>(null);
  const [isFirebaseActive, setIsFirebaseActive] = useState(false);
  const [onlineRoom, setOnlineRoom] = useState<RoomData | null>(null);
  const [currentPlayerRole, setCurrentPlayerRole] = useState<"player1" | "player2" | null>(null);
  const [activeRoomsCount, setActiveRoomsCount] = useState<number>(14);
  const [lobbySearchInput, setLobbySearchInput] = useState("");

  // Firebase Auth and user synchronization state
  const [firebaseAuth, setFirebaseAuth] = useState<Auth | null>(null);
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);

  // Parse and initialize Firebase config on mount via static fetch endpoint to bypass typescript bundle compile errors
  useEffect(() => {
    const fetchAndLoadConfig = async () => {
      try {
        const response = await fetch("/firebase-applet-config.json");
        if (response.ok) {
          const config = await response.json();
          const bundle: FirebaseBundle = tryInitializeFirebase(config);
          if (bundle.db) {
            setFirestore(bundle.db);
            setIsFirebaseActive(true);
            console.log("[APP] Firestore successfully loaded and attached to app lifecycle.");
            // Validate connection to Firestore as per critical security guidance
            try {
              await getDocFromServer(doc(bundle.db, "test", "connection"));
            } catch (err: any) {
              if (err instanceof Error && err.message.toLowerCase().includes("offline")) {
                console.warn("[APP] Firestore offline connection test verified: Client is operating in cached sandbox state.");
              } else {
                console.info("[APP] Firestore connection status verified:", err?.message || String(err));
              }
            }
          }
          if (bundle.auth) {
            setFirebaseAuth(bundle.auth);
          }
        }
      } catch (err) {
        console.info("[APP] Firestore fallback handled: Running in browser-secure local database sandbox.");
      }
    };
    fetchAndLoadConfig();
  }, []);

  // Listen to Auth State changes on the cloud
  useEffect(() => {
    if (!firebaseAuth || !firestore) return;

    const unsubscribe = onAuthStateChanged(firebaseAuth, async (authUser) => {
      if (authUser) {
        setCurrentUser(authUser);
        setHasEntered(true);
        try {
          const userDocRef = doc(firestore, "users", authUser.uid);
          let userDoc;
          try {
            userDoc = await getDoc(userDocRef);
          } catch (offlineErr: any) {
            const errStr = offlineErr instanceof Error ? offlineErr.message : String(offlineErr);
            if (errStr.toLowerCase().includes("permission") || offlineErr?.code === "permission-denied") {
              handleFirestoreError(offlineErr, OperationType.GET, `users/${authUser.uid}`, authUser);
            }
            console.warn("[AUTH] Server profile document fetch failed, using cached offline or local state:", offlineErr);
            const offlineVal = localStorage.getItem("omniboard_profile");
            let offlineProfile: any = {};
            if (offlineVal) {
              try { offlineProfile = JSON.parse(offlineVal); } catch (e) {}
            }
            const fallbackProfile: UserProfile = {
              uid: authUser.uid,
              username: authUser.displayName || authUser.email?.split("@")[0] || offlineProfile.username || "Contender",
              elo: typeof offlineProfile.elo === "number" ? offlineProfile.elo : 1500,
              winRate: typeof offlineProfile.winRate === "number" ? offlineProfile.winRate : 0,
              wins: typeof offlineProfile.wins === "number" ? offlineProfile.wins : 0,
              losses: typeof offlineProfile.losses === "number" ? offlineProfile.losses : 0
            };
            setUserProfile(fallbackProfile);
            addCommentary(`SYSTEM ACCESS: Running profile in local offline sandbox mode.`);
            return;
          }

          if (userDoc && userDoc.exists()) {
            const dbProfile = userDoc.data() as UserProfile;
            setUserProfile(dbProfile);
            addCommentary(`SYSTEM ACCESS GRANTED. PROFILE RETRIEVED: ${dbProfile.username} (ELO: ${dbProfile.elo})`);
          } else {
            // New user - carry over offline stats or set base values
            const offlineVal = localStorage.getItem("omniboard_profile");
            let offlineProfile: any = {};
            if (offlineVal) {
              try { offlineProfile = JSON.parse(offlineVal); } catch (e) {}
            }
            const syncedProfile: UserProfile = {
              uid: authUser.uid,
              username: authUser.displayName || authUser.email?.split("@")[0] || "Contender_" + authUser.uid.substring(0, 4),
              elo: typeof offlineProfile.elo === "number" ? offlineProfile.elo : 1500,
              winRate: typeof offlineProfile.winRate === "number" ? offlineProfile.winRate : 0,
              wins: typeof offlineProfile.wins === "number" ? offlineProfile.wins : 0,
              losses: typeof offlineProfile.losses === "number" ? offlineProfile.losses : 0
            };
            try {
              await setDoc(userDocRef, syncedProfile);
            } catch (writeErr: any) {
              const errStr = writeErr instanceof Error ? writeErr.message : String(writeErr);
              if (errStr.toLowerCase().includes("permission") || writeErr?.code === "permission-denied") {
                handleFirestoreError(writeErr, OperationType.WRITE, `users/${authUser.uid}`, authUser);
              }
              console.warn("[AUTH] Failed to initialize cloud document due to connection or offline state:", writeErr);
            }
            setUserProfile(syncedProfile);
            addCommentary(`NEW CLOUD RECORD PROVISIONED FOR ACCREDITED USER: ${syncedProfile.username}`);
          }
        } catch (err: any) {
          const errStr = err instanceof Error ? err.message : String(err);
          if (errStr.toLowerCase().includes("permission") || err?.code === "permission-denied") {
            handleFirestoreError(err, OperationType.GET, `users/${authUser.uid}`, authUser);
          }
          console.warn("[AUTH] Non-critical error initializing cloud profile document:", err);
        }
      } else {
        setCurrentUser(null);
      }
    });

    return () => unsubscribe();
  }, [firebaseAuth, firestore]);

  const handleGoogleLogin = async () => {
    if (!firebaseAuth) {
      addCommentary("SYSTEM LOG: Firebase Auth is initializing. Please try again in a moment.", true);
      return;
    }
    try {
      const provider = new GoogleAuthProvider();
      const res = await signInWithPopup(firebaseAuth, provider);
      addCommentary(`AUTHENTICATION INTERACTION INITIATED. IDENTIFIER: ${res.user.displayName}`);
    } catch (err) {
      console.error("[AUTH] Login popup error:", err);
      addCommentary(`SYSTEM AUTH REJECTED: ${err instanceof Error ? err.message : String(err)}`, true);
    }
  };

  const handleGoogleLogout = async () => {
    if (!firebaseAuth) return;
    try {
      await signOut(firebaseAuth);
      setCurrentUser(null);
      setHasEntered(false);
      // Reset back to a fresh or simulated local profile upon logging out
      const offlineProfile: UserProfile = {
        uid: "local_" + Math.random().toString(36).substring(2, 9),
        username: "Grandmaster_77",
        elo: 2140,
        winRate: 68.4,
        wins: 13,
        losses: 6
      };
      setUserProfile(offlineProfile);
      addCommentary("SECURE USER CHANNEL TO CLOUD DETACHED. DEVOLVED TO LOCAL OFFLINE PLAYGROUND.");
    } catch (err) {
      console.error("[AUTH] Sign out error:", err);
    }
  };

  // Persist local profiling coordinates
  useEffect(() => {
    localStorage.setItem("omniboard_profile", JSON.stringify(userProfile));
  }, [userProfile]);

  useEffect(() => {
    localStorage.setItem("omniboard_history", JSON.stringify(matchHistory));
  }, [matchHistory]);

  // Generic helper to push narration logs and vocalize speech
  const speakText = (text: string) => {
    if (!isVoiceEnabled || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      
      // Clean system logs / status updates so the announcer sounds fully natural and immersive
      let cleanText = text
        .replace(/\[\d+(\.\d+)?s\]/g, "") // remove timing offsets
        .replace(/^[A-Z0-9_\s\[\]():\-\/\\#]+[:\-]/g, "") // remove SYSTEM LOGS:, etc.
        .trim();
        
      if (!cleanText) return;
      
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = 1.05; // fast-paced professional gaming commentator rate
      utterance.pitch = 1.0;
      
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find((v) => 
        v.lang.startsWith("en") && 
        (v.name.includes("Google") || v.name.includes("Natural") || v.name.includes("Announcer") || v.name.includes("Zira") || v.name.includes("Male") || v.name.includes("Female"))
      );
      if (preferred) {
        utterance.voice = preferred;
      } else {
        const fallback = voices.find((v) => v.lang.startsWith("en"));
        if (fallback) utterance.voice = fallback;
      }
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn("TTS warning:", err);
    }
  };

  const addCommentary = (text: string, isHint = false) => {
    const now = new Date();
    const formattedTime = `[${(Math.random() * 3 + 1).toFixed(1)}s]`;
    const newLog: CommentaryLog = {
      id: Math.random().toString(),
      timestamp: now.toISOString(),
      latencyText: formattedTime,
      text,
      isHint
    };
    setCommentaryLogs((prev) => [...prev, newLog]);
    
    // Only speak non-hint active commentary logs or player notifications
    if (!isHint) {
      speakText(text);
    }
  };

  const addHistory = (opponent: string, result: "VICTORY" | "DEFEAT", game: string) => {
    const newHistory = { opponent, result, game, time: "Just now" };
    setMatchHistory((prev) => [newHistory, ...prev]);
  };

  const incrementWinsLosses = (isWin: boolean) => {
    setUserProfile((prev) => {
      const nextWins = isWin ? prev.wins + 1 : prev.wins;
      const nextLosses = !isWin ? prev.losses + 1 : prev.losses;
      const total = nextWins + nextLosses;
      const winRate = total > 0 ? (nextWins / total) * 100 : 0;
      const eloShift = isWin ? 15 : -12;
      const nextElo = Math.max(100, prev.elo + eloShift);
      const updated = {
        ...prev,
        wins: nextWins,
        losses: nextLosses,
        winRate,
        elo: nextElo
      };

      if (isFirebaseActive && firestore && currentUser) {
        updateDoc(doc(firestore, "users", currentUser.uid), {
          wins: nextWins,
          losses: nextLosses,
          winRate,
          elo: nextElo
        }).catch((err) => {
          const errStr = err instanceof Error ? err.message : String(err);
          if (errStr.toLowerCase().includes("permission") || err?.code === "permission-denied") {
            handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}`, currentUser);
          }
          console.error("[FIRESTORE] Syncing wins/losses failed:", err);
        });
      }

      return updated;
    });
  };

  // Launch a custom comment text query directly using process target parameters
  const triggerCommentaryWithText = async (customPrompt: string) => {
    addCommentary(`ANALYZING PROMPT: "${customPrompt}"`, true);
    try {
      const gName = selectedGameId ? GAMES_LIST.find((g) => g.id === selectedGameId)?.name : "Launcher";
      const res = await fetch("/api/commentary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameId: gName,
          boardText: "Sector orbital alignment view",
          playerText: `The player query describes: "${customPrompt}"`,
          lastMove: customPrompt
        }),
      });
      const data = await res.json();
      if (data.text) {
        addCommentary(data.text);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Create room code logic
  const handleCreateRoom = async (gameId: GameID) => {
    const lobbyId = Math.random().toString(36).substring(2, 8).toUpperCase();
    const freshBoard = getInitialBoard(gameId);

    const roomObj: RoomData = {
      roomId: lobbyId,
      gameId,
      status: "waiting",
      hostId: userProfile.uid,
      hostName: userProfile.username,
      boardState: JSON.stringify(freshBoard),
      turn: "player1",
      updatedAt: Date.now()
    };

    setSelectedGameId(gameId);

    if (isFirebaseActive && firestore) {
      try {
        await setDoc(doc(firestore, "rooms", lobbyId), roomObj);
        addCommentary(`SECURE CLOUD MATCH LOBBY ESTABLISHED. CODE: ${lobbyId}`);
        setCurrentPlayerRole("player1");
        
        // Listen to room updates
        onSnapshot(doc(firestore, "rooms", lobbyId), (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.data() as RoomData;
            setOnlineRoom(data);
          }
        }, (err: any) => {
          const errStr = err instanceof Error ? err.message : String(err);
          if (errStr.toLowerCase().includes("permission") || err?.code === "permission-denied") {
            handleFirestoreError(err, OperationType.GET, `rooms/${lobbyId}`, currentUser);
          }
          console.warn("[FIRESTORE] Room subscription error:", err);
        });
      } catch (err: any) {
        const errStr = err instanceof Error ? err.message : String(err);
        if (errStr.toLowerCase().includes("permission") || err?.code === "permission-denied") {
          handleFirestoreError(err, OperationType.CREATE, `rooms/${lobbyId}`, currentUser);
        }
        console.error("Room creation in Firestore unsuccessful:", err);
      }
    } else {
      // Local mock multiplayer matching fallback sequence
      setOnlineRoom(roomObj);
      setCurrentPlayerRole("player1");
      addCommentary(`LOCAL LOBBY CREATED. CODE: ${lobbyId}`);
      addCommentary("SEARCHING SECTOR CHANNELS FOR AN INCOMING PLAYER SIGNAL...", true);

      // Simulate a guest joining after 3.2 seconds
      setTimeout(() => {
        setOnlineRoom((prev) => {
          if (!prev) return null;
          addCommentary("CHALLENGER IDENTIFIED. MATCH CONNECTED! ENJOY REAL-TIME PLAY.");
          return {
            ...prev,
            status: "playing",
            guestId: "opponent_bot_smart",
            guestName: "Challenger_AI"
          };
        });
      }, 3200);
    }
  };

  // Join existing room
  const handleJoinRoom = async (lobbyId: string) => {
    if (isFirebaseActive && firestore) {
      try {
        const docRef = doc(firestore, "rooms", lobbyId);
        let snap;
        try {
          snap = await getDoc(docRef);
        } catch (offlineErr: any) {
          const errStr = offlineErr instanceof Error ? offlineErr.message : String(offlineErr);
          if (errStr.toLowerCase().includes("permission") || offlineErr?.code === "permission-denied") {
            handleFirestoreError(offlineErr, OperationType.GET, `rooms/${lobbyId}`, currentUser);
          }
          throw offlineErr;
        }

        if (snap.exists()) {
          const roomData = snap.data() as RoomData;
          await updateDoc(docRef, {
            guestId: userProfile.uid,
            guestName: userProfile.username,
            status: "playing",
            updatedAt: Date.now()
          });
          
          setSelectedGameId(roomData.gameId);
          setCurrentPlayerRole("player2"); // You are Guest
          addCommentary(`CONNECTED TO LOBBY ROOM ${lobbyId}. PLAYER ROLE ASSIGNED.`);

          // listen to active room
          onSnapshot(docRef, (snapshot) => {
            if (snapshot.exists()) {
              setOnlineRoom(snapshot.data() as RoomData);
            }
          }, (err: any) => {
            const errStr = err instanceof Error ? err.message : String(err);
            if (errStr.toLowerCase().includes("permission") || err?.code === "permission-denied") {
              handleFirestoreError(err, OperationType.GET, `rooms/${lobbyId}`, currentUser);
            }
            console.warn("[FIRESTORE] Room connection snapshot subscription error:", err);
          });
        } else {
          addCommentary(`ERROR: Room ${lobbyId} not found on server grid.`, true);
        }
      } catch (err: any) {
        const errStr = err instanceof Error ? err.message : String(err);
        if (errStr.toLowerCase().includes("permission") || err?.code === "permission-denied") {
          handleFirestoreError(err, OperationType.UPDATE, `rooms/${lobbyId}`, currentUser);
        }
        console.error("Room connection or join error:", err);
      }
    } else {
      // Offline fallback join
      addCommentary(`SIMULATED JOIN: Joining room ${lobbyId}. Establishing passes.`);
      const mockObj: RoomData = {
        roomId: lobbyId,
        gameId: "chess",
        status: "playing",
        hostId: "challenger_host",
        hostName: "LobbyHost_99",
        guestId: userProfile.uid,
        guestName: userProfile.username,
        boardState: JSON.stringify(getInitialBoard("chess")),
        turn: "player1",
        updatedAt: Date.now()
      };
      setOnlineRoom(mockObj);
      setCurrentPlayerRole("player2");
      setSelectedGameId("chess");
    }
  };

  // Leave active room
  const handleLeaveRoom = () => {
    setOnlineRoom(null);
    setSelectedGameId(null);
    setCurrentPlayerRole(null);
    addCommentary("Lobby context disconnected.");
  };

  // Update multiplayer board layout values
  const updateOnlineBoard = async (
    updatedBoard: GameStateRep,
    nextTurn: "player1" | "player2",
    winnerVal?: "player1" | "player2" | "draw" | null
  ) => {
    if (!onlineRoom) return;

    const serialize = JSON.stringify(updatedBoard);

    if (isFirebaseActive && firestore) {
      try {
        await updateDoc(doc(firestore, "rooms", onlineRoom.roomId), {
          boardState: serialize,
          turn: nextTurn,
          winner: winnerVal || null,
          status: winnerVal ? "finished" : "playing",
          updatedAt: Date.now()
        });
      } catch (err: any) {
        const errStr = err instanceof Error ? err.message : String(err);
        if (errStr.toLowerCase().includes("permission") || err?.code === "permission-denied") {
          handleFirestoreError(err, OperationType.UPDATE, `rooms/${onlineRoom.roomId}`, currentUser);
        }
        console.error("Board state update on cloud grid failed:", err);
      }
    } else {
      setOnlineRoom((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          boardState: serialize,
          turn: nextTurn,
          winner: winnerVal || null,
          status: winnerVal ? "finished" : "playing"
        };
      });
    }
  };


  return (
    <div className="relative min-h-screen max-h-screen flex flex-col p-5 gap-5 text-slate-100 font-sans select-none overflow-hidden bg-[#04020a]" id="main-frame">
      
      {/* Immersive colourful gaming environment background animation overlay */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        {/* Neon glowing lighting design blobs */}
        <div className="absolute top-[5%] left-[10%] w-[350px] h-[350px] bg-indigo-600/15 rounded-full blur-[110px] animate-pulse"></div>
        <div className="absolute bottom-[20%] right-[10%] w-[450px] h-[450px] bg-pink-600/15 rounded-full blur-[140px] animate-pulse" style={{ animationDuration: "12s" }}></div>
        <div className="absolute top-[40%] left-[50%] w-[320px] h-[320px] bg-violet-600/10 rounded-full blur-[100px]" style={{ animationDuration: "6s" }}></div>
        
        <img
          src="https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80&w=1920"
          alt="Gaming backdrop"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover filter brightness-[0.4] contrast-[1.1] blur-[1px] opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b0416]/80 via-[#070514]/95 to-[#04020a] mix-blend-color-dodge"></div>
      </div>

      <AnimatePresence mode="wait">
        {!hasEntered ? (
          <motion.div
            key="login-landing"
            initial={{ opacity: 0, scale: 0.96, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -15 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="flex-1 flex flex-col items-center justify-center z-10 p-4"
          >
            <div
              className="w-full max-w-md bg-slate-950/70 backdrop-blur-xl border border-slate-800/80 rounded-3xl p-8 flex flex-col shadow-2xl relative"
              id="login-card"
            >
              <div className="absolute top-0 left-12 right-12 h-[1.5px] bg-gradient-to-r from-transparent via-indigo-500 to-transparent shadow-[0_0_15px_rgba(99,102,241,0.5)]"></div>

              {/* Logo icon display */}
              <div className="text-center mb-7">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-600 to-pink-500 p-[1.5px] mb-4 shadow-[0_0_20px_rgba(139,92,246,0.3)]">
                  <div className="w-full h-full bg-[#05030f] rounded-2xl flex items-center justify-center">
                    <Gamepad2 className="w-7 h-7 text-indigo-400" />
                  </div>
                </div>
                
                <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-400 via-indigo-300 to-violet-400 tracking-widest uppercase">
                  OMNIBOARD ENGINE
                </h1>
                <p className="text-[9px] text-slate-500 font-mono uppercase tracking-widest mt-1.5 font-bold">
                  THE QUANTUM MULTI-GAME COCKPIT
                </p>
              </div>

              <div className="flex flex-col gap-5">
                {/* Option 1: Official login anchor */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] font-mono uppercase tracking-wider text-slate-500 font-bold block ml-1">
                    IDENTITY NODE VALIDATOR
                  </label>
                  <button
                    onClick={handleGoogleLogin}
                    className="w-full py-4 px-4 bg-gradient-to-r from-indigo-650 via-purple-600 to-indigo-700 hover:from-indigo-550 hover:via-purple-500 hover:to-indigo-600 text-white rounded-xl border border-indigo-500/20 cursor-pointer flex items-center justify-center gap-3 font-semibold font-mono text-[11px] uppercase tracking-wider transition-all duration-350 transform hover:scale-[1.02] active:scale-95"
                  >
                    <LogIn className="w-4 h-4 text-emerald-400 animate-pulse" />
                    <span>SECURE DIRECT GOOGLE LOGIN</span>
                  </button>
                </div>

                {/* Nice clean separator */}
                <div className="relative my-2 flex items-center justify-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-800/85"></div>
                  </div>
                  <span className="relative px-3.5 bg-[#05030f]/60 text-[9.5px] font-mono text-slate-500 tracking-wider">
                    OR ENLIST GUEST CALLSIGN
                  </span>
                </div>

                {/* Option 2: Guest alias custom log-in */}
                <div className="flex flex-col gap-4">
                  <div>
                    <label className="text-[9px] font-mono uppercase tracking-wider text-slate-500 font-bold block ml-1 mb-1.5">
                      CHOOSE PLAYER MONIKER
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-indigo-400/80 font-mono text-xs select-none">
                        @
                      </span>
                      <input
                        type="text"
                        value={guestNameInput}
                        onChange={(e) => setGuestNameInput(e.target.value.slice(0, 16))}
                        placeholder="Grandmaster_77"
                        className="w-full bg-slate-900/40 hover:bg-slate-900/70 focus:bg-slate-950/90 text-indigo-150 placeholder-slate-700 font-mono text-xs rounded-xl pl-8 pr-4 py-3 border border-slate-800/80 focus:border-indigo-500/50 outline-none transition-all duration-200"
                        id="moniker-input-field"
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      const finalName = guestNameInput.trim() || "Challenger_77";
                      setUserProfile((prev) => ({
                        ...prev,
                        username: finalName
                      }));
                      setHasEntered(true);
                      addCommentary(`SYSTEM ACCESS GRANTED: Running profile context with moniker @${finalName}.`);
                    }}
                    className="w-full py-3.5 px-4 bg-slate-900/60 hover:bg-slate-900 text-indigo-300 rounded-xl border border-slate-800 hover:border-indigo-500/25 font-bold font-mono text-[10px] uppercase tracking-widest transition-all cursor-pointer flex items-center justify-center gap-2 transform active:scale-95"
                  >
                    <Gamepad2 className="w-4 h-4 text-pink-400" />
                    <span>LAUNCH ENGINE RUNTIME</span>
                  </button>
                </div>
              </div>

              {/* Status info bar */}
              <div className="mt-8 pt-4 border-t border-slate-900 flex items-center justify-between text-[8px] font-mono text-slate-600">
                <div className="flex items-center gap-1.5">
                  <Cpu className="w-3 h-3 text-indigo-500/50 animate-spin" style={{ animationDuration: "12s" }} />
                  <span>CORE_MATRIX_ACTIVE</span>
                </div>
                <span>SSL PROTECTED SANDBOX</span>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="gaming- cockpit"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="flex-1 flex flex-col gap-4 min-h-0 z-10"
          >
            {/* Elegant upper System status header block */}
            <Header
              user={userProfile}
              isFirebaseActive={isFirebaseActive}
              currentUser={currentUser}
              onLogin={handleGoogleLogin}
              onLogout={handleGoogleLogout}
            />

            {/* Main Interactive Grid */}
            <div className="flex-1 grid grid-cols-12 gap-6 min-h-0 overflow-hidden w-full max-w-7xl mx-auto" id="main-frame-grid">
              
              {/* Left Side: Game workspace view */}
              <div className="col-span-12 lg:col-span-8 flex flex-col justify-center items-center min-h-0 overflow-visible relative" id="left-game-arena">
                {selectedGameId === null ? (
                  <div className="w-full max-w-2xl bg-slate-950/45 backdrop-blur-md border border-slate-800/40 rounded-3xl p-6 flex flex-col justify-center items-center shadow-2xl relative">
                    <div className="text-center mb-1 shrink-0">
                      <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-400 via-indigo-300 to-violet-400 tracking-wider uppercase">
                        OMNIBOARD ENGINE
                      </h1>
                      <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest mt-1">
                        Select an orbiting matrix game to play
                      </p>
                    </div>

                    <div className="w-full h-[480px] flex items-center justify-center relative">
                      <RadialLauncher
                        onSelectGame={(id) => {
                          setSelectedGameId(id);
                          setLobbyGameId(id);
                        }}
                        selectedGameId={selectedGameId}
                        activeRoomsCount={activeRoomsCount}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="w-full max-w-xl bg-slate-950/60 backdrop-blur-md border border-slate-800/80 rounded-3xl p-6 flex flex-col justify-center items-center shadow-2xl min-h-0 overflow-visible relative">
                    <div className="w-full h-full min-h-0 overflow-y-auto">
                      <GameBoard
                        gameId={selectedGameId}
                        onExit={() => {
                          setSelectedGameId(null);
                          if (onlineRoom) handleLeaveRoom();
                        }}
                        onAddCommentary={addCommentary}
                        onAddHistory={addHistory}
                        onIncrementWinsLosses={incrementWinsLosses}
                        onlineRoom={onlineRoom}
                        onUpdateOnlineBoard={updateOnlineBoard}
                        currentPlayerRole={currentPlayerRole}
                        botDifficulty={botDifficulty}
                        isVoiceEnabled={isVoiceEnabled}
                        setIsVoiceEnabled={setIsVoiceEnabled}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Right Side Sidebar Panel: User metadata, caliber slider/tabs, and live narration logs */}
              <div className="col-span-12 lg:col-span-4 flex flex-col gap-4.5 min-h-0 overflow-hidden bg-slate-950/40 backdrop-blur-md rounded-3xl border border-slate-800/60 p-5 shadow-2xl" id="right-control-panel">
                
                {/* User Details & Identity profile block with actions */}
                <div className="bg-slate-900/60 rounded-2xl border border-slate-800/70 p-4.5 flex items-center justify-between shadow-lg" id="profile-block">
                  <div className="flex items-center gap-3 w-full justify-between">
                    <div className="flex items-center gap-3">
                      {currentUser?.photoURL ? (
                        <img
                          src={currentUser.photoURL}
                          alt={userProfile.username}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-xl border border-indigo-500/30 object-cover shadow-md"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 border border-white/10 flex items-center justify-center text-xs font-bold font-mono shadow-md text-white">
                          {userProfile.username.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-black text-slate-150 uppercase truncate max-w-[140px]">
                          {userProfile.username}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] font-mono font-black text-indigo-300">
                            {userProfile.elo} ELO
                          </span>
                          <span className="w-1 h-1 rounded-full bg-slate-700"></span>
                          <span className="text-[9.5px] font-mono text-slate-450 uppercase">
                            WIN: {userProfile.winRate.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </div>

                    {currentUser ? (
                      <button
                        onClick={handleGoogleLogout}
                        className="text-[10px] font-mono font-bold hover:text-rose-405 text-slate-500 hover:scale-105 active:scale-95 flex items-center gap-1.5 transition-all cursor-pointer bg-slate-950/45 px-3 py-2 rounded-xl border border-slate-800 hover:border-rose-900/40"
                        title="Disconnect credentials"
                      >
                        <LogOut className="w-3.5 h-3.5 text-rose-500/85" />
                        <span>EXIT</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => setHasEntered(false)}
                        className="text-[10px] font-mono font-bold hover:text-indigo-400 text-slate-500 hover:scale-105 active:scale-95 flex items-center gap-1.5 transition-all cursor-pointer bg-slate-950/45 px-3 py-2 rounded-xl border border-slate-800 hover:border-indigo-900/40"
                        title="Return to authentication gate"
                      >
                        <LogOut className="w-3.5 h-3.5 text-indigo-500/80" />
                        <span>LOGOUT</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Mode Selector Tabs: Local Bot Training vs Online Network */}
                <div className="grid grid-cols-2 bg-slate-950/80 border border-slate-900 rounded-xl p-1 gap-1" id="mode-tabs">
                  <button
                    onClick={() => setSidebarTab("local")}
                    className={`py-2 text-[10px] font-bold font-mono tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      sidebarTab === "local" && onlineRoom === null
                        ? "text-indigo-400 bg-indigo-500/10 border border-indigo-500/15"
                        : "text-slate-500 hover:text-slate-350 border border-transparent"
                    }`}
                  >
                    <Bot className="w-3.5 h-3.5" />
                    <span>BOT TRAINING</span>
                  </button>
                  <button
                    onClick={() => {
                      setSidebarTab("online");
                      addCommentary("SYSTEM ACCESS: Connected to online communications gateway.");
                    }}
                    className={`py-2 text-[10px] font-bold font-mono tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      sidebarTab === "online" || onlineRoom !== null
                        ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/15"
                        : "text-slate-500 hover:text-slate-350 border border-transparent"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>ONLINE NETWORK</span>
                  </button>
                </div>

                {/* Sub-panel Content based on active state tab */}
                {sidebarTab === "local" && onlineRoom === null ? (
                  /* Bot Difficulty calibrator tabs */
                  <div className="bg-slate-900/40 rounded-2xl border border-slate-800 p-4 flex flex-col gap-3" id="difficulty-caliber-tabs">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-mono font-bold text-indigo-300 tracking-wider block">
                        🧠 BOT CORE CALIBER
                      </span>
                      <span className="text-[8.5px] font-mono font-normal text-slate-500">DYNAMIC MODULATOR</span>
                    </div>
                    
                    <div className="grid grid-cols-3 bg-slate-950/80 rounded-xl p-1 gap-1 border border-slate-900">
                      {(["Easy", "Medium", "Hard"] as const).map((diff) => {
                        const isActive = botDifficulty === diff;
                        const activeColor = 
                          diff === "Easy" ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20 shadow-emerald-500/5" :
                          diff === "Medium" ? "text-amber-400 bg-amber-400/10 border-amber-400/20 shadow-amber-400/5" :
                          "text-rose-400 bg-rose-500/10 border-rose-500/20 shadow-rose-500/5";

                        return (
                          <button
                            key={diff}
                            onClick={() => {
                              setBotDifficulty(diff);
                              addCommentary(`SYSTEM ACCESS: Bot caliber adjusted to ${diff.toUpperCase()} mode.`);
                            }}
                            className={`py-1.5 text-[10px] font-black font-mono rounded-lg transition-all border cursor-pointer active:scale-95 ${
                              isActive 
                                ? `${activeColor} shadow-md border` 
                                : "text-slate-500 border-transparent hover:text-slate-350 hover:bg-slate-900/60"
                            }`}
                          >
                            {diff.toUpperCase()}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* Multiplayer Network matching portal */
                  <div className="bg-slate-900/40 rounded-2xl border border-slate-800 p-4 flex flex-col gap-4" id="online-multiplayer-portal">
                    {onlineRoom ? (
                      /* Active Room details dashboard */
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono font-bold text-emerald-400 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            MATCH SECTOR SYNCHRONIZED
                          </span>
                          <span className="text-[9px] font-mono text-slate-500 font-bold uppercase">
                            {onlineRoom.gameId}
                          </span>
                        </div>

                        <div className="flex items-center justify-between bg-slate-950 px-3.5 py-3 rounded-xl border border-slate-900">
                          <span className="text-[9px] font-mono text-slate-500 font-bold uppercase">SECURE CODE</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-black text-indigo-300 tracking-widest select-text">
                              {onlineRoom.roomId}
                            </span>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(onlineRoom.roomId);
                                addCommentary(`SYSTEM ACCESS: Space room code ${onlineRoom.roomId} copied successfully.`);
                              }}
                              className="px-2 py-1 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 rounded-lg text-[9px] font-mono cursor-pointer transition-all active:scale-95"
                            >
                              COPY
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-col gap-1.5 mt-1">
                          <div className="flex justify-between items-center py-1.5 border-b border-slate-950/65">
                            <span className="text-slate-500 font-mono text-[9px] uppercase">Host Node:</span>
                            <span className="text-xs font-bold font-mono text-indigo-300 max-w-[120px] truncate">{onlineRoom.hostName}</span>
                          </div>
                          <div className="flex justify-between items-center py-1.5 border-b border-slate-950/65">
                            <span className="text-slate-500 font-mono text-[9px] uppercase">Guest Node:</span>
                            <span className="text-xs font-bold font-mono text-pink-400 max-w-[120px] truncate">
                              {onlineRoom.guestName || "WAITING CHALLENGER..."}
                            </span>
                          </div>
                          <div className="flex justify-between items-center py-1.5">
                            <span className="text-slate-500 font-mono text-[9px] uppercase">Room State:</span>
                            <span className={`text-[10px] font-bold font-mono uppercase tracking-wider ${
                              onlineRoom.status === "playing" ? "text-emerald-400 animate-pulse" : "text-amber-400"
                            }`}>
                              {onlineRoom.status}
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={handleLeaveRoom}
                          className="w-full mt-2 bg-rose-950/20 hover:bg-rose-950/45 border border-rose-900/40 text-rose-400 font-bold font-mono text-[10px] uppercase py-2.5 rounded-xl cursor-pointer transition-all active:scale-95"
                        >
                          DISCONNECT LOBBY
                        </button>
                      </div>
                    ) : (
                      /* No Room active - Host/Join Lobby Controls */
                      <div className="flex flex-col gap-4">
                        {/* Host controls */}
                        <div className="flex flex-col gap-2">
                          <label className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest block font-bold">
                            Configure Match Frame
                          </label>
                          <div className="flex gap-2">
                            <select
                              value={lobbyGameId}
                              onChange={(e) => setLobbyGameId(e.target.value as GameID)}
                              className="bg-slate-950 border border-slate-850/80 rounded-xl px-3 py-2.5 text-xs text-indigo-300 font-mono outline-none focus:border-indigo-500/50 flex-1 cursor-pointer"
                            >
                              {GAMES_LIST.map((game) => (
                                <option key={game.id} value={game.id}>
                                  {game.emoji} {game.name}
                                </option>
                              ))}
                            </select>

                            <button
                              onClick={() => {
                                handleCreateRoom(lobbyGameId);
                              }}
                              className="bg-gradient-to-r from-indigo-650 via-purple-650 to-pink-600 hover:from-indigo-550 hover:via-purple-550 hover:to-pink-500 text-white font-bold font-mono text-[10px] uppercase tracking-wider px-4 py-2.5 rounded-xl border border-indigo-500/20 shadow-lg cursor-pointer transform active:scale-95 whitespace-nowrap"
                            >
                              Host Room
                            </button>
                          </div>
                        </div>

                        {/* Separator line style */}
                        <div className="relative my-1 flex items-center justify-center">
                          <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-slate-950"></div>
                          </div>
                          <span className="relative px-3.5 bg-[#05030f]/20 text-[8.5px] font-mono text-slate-500 tracking-wider font-bold">
                            OR ENLIST BY PASS-CODE
                          </span>
                        </div>

                        {/* Join controllers */}
                        <div className="flex flex-col gap-2">
                          <label className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest block font-bold">
                            Join Remote Matrix
                          </label>
                          <div className="relative">
                            <input
                              type="text"
                              value={jointCode}
                              onChange={(e) => setJointCode(e.target.value.toUpperCase().slice(0, 10))}
                              placeholder="ENTER 6-DIGIT CODE"
                              className="w-full bg-slate-950 border border-slate-850/80 focus:border-indigo-500/30 rounded-xl py-3 px-4.5 text-xs font-mono text-indigo-150 outline-none placeholder:text-slate-700 tracking-widest uppercase"
                            />
                            <button
                              onClick={() => {
                                if (jointCode.trim()) {
                                  handleJoinRoom(jointCode.trim());
                                  setJointCode("");
                                }
                              }}
                              className="absolute right-2 top-1.5 bg-indigo-600 hover:bg-indigo-500 border border-indigo-500/20 text-white px-3 py-1.5 rounded-lg text-[10px] font-bold font-mono uppercase tracking-wider transition-all cursor-pointer active:scale-95"
                            >
                              JOIN
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Quantum Commentary text stream live feeds */}
                <div className="flex-1 flex flex-col min-h-0 bg-slate-900/15 rounded-2xl border border-slate-800/30 overflow-hidden" id="speech-commentary-console">
                  <QuantumNarrator logs={commentaryLogs} onTriggerManualCommentary={triggerCommentaryWithText} />
                </div>

              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
