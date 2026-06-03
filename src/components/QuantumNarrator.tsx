import { useEffect, useRef, useState, FormEvent } from "react";
import { CommentaryLog } from "../types";
import { Send, Sparkles } from "lucide-react";

interface QuantumNarratorProps {
  logs: CommentaryLog[];
  onTriggerManualCommentary: (customContext: string) => void;
}

export default function QuantumNarrator({ logs, onTriggerManualCommentary }: QuantumNarratorProps) {
  const [inputText, setInputText] = useState("");
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  // Auto scroll narrator feed to bottom
  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onTriggerManualCommentary(inputText.trim());
    setInputText("");
  };

  return (
    <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-3xl flex-1 flex flex-col h-full overflow-hidden" id="quantum-narrator">
      <div className="flex justify-between items-center mb-4 shrink-0">
        <h3 className="text-xs font-black uppercase tracking-widest text-slate-500">
          Quantum Narrator
        </h3>
        <span className="flex items-center gap-1 text-[9px] font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
          <Sparkles className="w-2.5 h-2.5" /> GEMINI LIVE
        </span>
      </div>

      {/* Narrative feed container */}
      <div className="flex-1 bg-slate-950/50 rounded-2xl border border-slate-800 p-4 font-mono text-xs overflow-hidden relative flex flex-col min-h-[160px]">
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 pb-4 max-h-[220px]">
          {logs.length === 0 ? (
            <div className="text-center text-slate-600 italic mt-8 text-[11px]">
              No commentary logs initiated yet. Launch an Orbit Game to trigger AI analysis!
            </div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className={`flex gap-2 text-slate-350 transition-opacity duration-300 ${log.isHint ? "opacity-75" : ""}`}>
                <span className={`${log.isHint ? "text-purple-400" : "text-indigo-400"} shrink-0 font-bold select-none`}>
                  {log.latencyText}
                </span>
                <p className={`${log.isHint ? "text-purple-300 italic" : "text-slate-300"} break-words`}>
                  {log.text}
                </p>
              </div>
            ))
          )}
          <div ref={feedEndRef} />
        </div>
        {/* Soft bottom gradient fade */}
        <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-slate-950 to-transparent pointer-events-none"></div>
      </div>

      {/* User contextual commentator trigger prompt */}
      <form onSubmit={handleSubmit} className="mt-3 relative shrink-0">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Ask AI to analyze board..."
          className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-[10px] font-mono placeholder:text-slate-600 text-white outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          className="absolute right-1 top-1 text-indigo-400 hover:text-indigo-300 p-1 bg-slate-900 border border-slate-800/80 rounded-lg cursor-pointer"
          title="Send manual prompt contextual hint"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
