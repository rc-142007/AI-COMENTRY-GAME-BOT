import { UserProfile } from "../types";
import { User as FirebaseUser } from "firebase/auth";
import { LogIn, LogOut } from "lucide-react";

interface HeaderProps {
  user: UserProfile;
  isFirebaseActive: boolean;
  currentUser: FirebaseUser | null;
  onLogin: () => void;
  onLogout: () => void;
}

export default function Header({
  user,
  isFirebaseActive,
  currentUser,
  onLogin,
  onLogout
}: HeaderProps) {
  return (
    <header className="flex justify-between items-center bg-slate-900/50 border border-slate-800 p-4 rounded-2xl" id="app-header">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center font-bold text-xl shadow-lg shadow-indigo-500/20">
          Ω
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
            OMNIBOARD ENGINE
          </h1>
          <p className="text-[9px] font-mono text-slate-500 uppercase tracking-widest sm:block hidden">
            Dynamic Multigame Matrix
          </p>
        </div>
      </div>
      
      <div className="flex items-center gap-4 sm:gap-6">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full animate-pulse ${currentUser ? "bg-green-500" : isFirebaseActive ? "bg-amber-400" : "bg-slate-600"}`}></span>
          <span className="text-xs font-mono text-slate-400 hidden md:inline">
            {currentUser 
              ? "DB: CLOUD_SYNCED" 
              : isFirebaseActive 
                ? "DB: LOCAL_READY (ANONYMOUS)" 
                : "DB: OFFLINE_SANDBOX"}
          </span>
        </div>

        {currentUser ? (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-3 bg-slate-950 px-4 py-2 rounded-full border border-slate-800">
              <div className="text-right">
                <p className="text-xs font-bold font-sans text-indigo-200">
                  {user.username}
                </p>
                <p className="text-[9px] font-mono text-indigo-400 uppercase tracking-tighter">
                  RANK #{user.elo >= 1800 ? "GRANDMASTER" : user.elo >= 1500 ? "MASTER" : "CONTENDER"} ({user.elo})
                </p>
              </div>
              {currentUser.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt={user.username}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full border border-indigo-500/40 object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 border border-white/20 flex items-center justify-center text-xs font-bold font-mono">
                  {user.username.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>

            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-950 hover:bg-red-950/40 border border-slate-800 hover:border-red-800/60 rounded-xl transition-all cursor-pointer text-xs font-mono text-slate-400 hover:text-red-400 font-bold active:scale-95"
              title="Disconnect authenticated profile"
              id="btn-logout"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">DISCONNECT</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-950/60 px-3 py-1.5 rounded-xl border border-slate-800/80 hidden sm:flex">
              <span className="text-[10px] font-mono text-slate-500">GUEST PROFILER</span>
            </div>

            <button
              onClick={onLogin}
              className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 border border-indigo-500/30 rounded-xl transition-all cursor-pointer text-xs font-bold shadow-lg shadow-indigo-500/15 text-white active:scale-95"
              id="btn-login"
            >
              <LogIn className="w-4 h-4" />
              <span>LOGIN WITH GOOGLE</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
