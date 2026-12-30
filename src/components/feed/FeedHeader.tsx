import { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, Search, Timer, TrendingUp, X, Zap } from "lucide-react";
import SafeAvatar from "@/components/SafeAvatar";
import ScreenTitle from "@/components/ScreenTitle";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";
import type { FeedStats } from "@/hooks/useFeed";

type Props = {
  displayName: string;
  photoURL: string | null;
  hasNewLikes: boolean;
  stats: FeedStats;
  query: string;
  onQueryChange: (query: string) => void;
  onProfile: () => void;
  onBell: () => void;
};

// Cabeçalho do Feed (fora da aba Social): avatar, sino, busca e resumo.
export default function FeedHeader({ displayName, photoURL, hasNewLikes, stats, query, onQueryChange, onProfile, onBell }: Props) {
  const searchRef = useRef<HTMLInputElement>(null);
  const isSearchActive = query.trim().length > 0;

  return (
    <div className="bg-card border-b border-border sticky top-0 z-40">
      <header className="px-6 py-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <button
            onClick={onProfile}
            className="w-10 h-10 rounded-full bg-secondary border border-purple-500/30 overflow-hidden flex items-center justify-center active:scale-95 transition-transform"
            aria-label="Ver perfil"
          >
            <SafeAvatar src={photoURL} name={displayName} alt="Profile" className="h-full w-full rounded-full" fallbackClassName="text-xs font-bold text-purple-500" />
          </button>
          <ScreenTitle title="Feed" className="text-center" />

          <button
            onClick={onBell}
            className="w-10 h-10 rounded-full bg-card border border-border text-muted-foreground flex items-center justify-center relative active:scale-95 transition-transform"
            aria-label="Ver curtidas recebidas"
          >
            <Bell size={20} />
            <AnimatePresence>
              {hasNewLikes && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-purple-500 rounded-full shadow-[0_0_8px_rgba(168,85,247,0.9)]"
                />
              )}
            </AnimatePresence>
          </button>
        </div>

        <motion.div
          animate={{ borderColor: query ? "rgba(147,51,234,0.6)" : "rgba(63,63,70,0.8)" }}
          className="flex items-center gap-3 bg-secondary border border-input rounded-xl px-4 py-3"
        >
          <Search size={16} className={`flex-shrink-0 transition-colors duration-200 ${query ? "text-purple-400" : "text-muted-foreground"}`} />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Buscar atletas ou atividades..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/70 outline-none"
          />
          <AnimatePresence>
            {query && (
              <motion.button
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.5 }}
                onClick={() => { onQueryChange(""); searchRef.current?.focus(); }}
                className="w-5 h-5 rounded-full bg-border flex items-center justify-center flex-shrink-0"
                aria-label="Limpar busca"
              >
                <X size={11} className="text-foreground/80" />
              </motion.button>
            )}
          </AnimatePresence>
        </motion.div>

        <AnimatePresence>
          {!isSearchActive && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="grid grid-cols-3 gap-2 overflow-hidden"
            >
              {[
                { label: "Corridas", value: stats.runsCount.toString(), unit: "", icon: <Zap size={14} /> },
                { label: "Distância", value: stats.totalKm, unit: "km", icon: <TrendingUp size={14} /> },
                { label: "Tempo", value: stats.totalTime, unit: "", icon: <Timer size={14} /> },
              ].map((s, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.06 }}
                  className={cn(GLASS_CARD_CLASS, "p-3 rounded-2xl relative overflow-hidden")}
                >
                  <p className="text-[7px] font-bold text-muted-foreground uppercase tracking-tighter mb-0.5">{s.label}</p>
                  <div className="flex items-baseline gap-0.5">
                    <span className="text-base font-black font-display">{s.value}</span>
                    {s.unit && <span className="text-[7px] font-bold text-purple-500">{s.unit}</span>}
                  </div>
                  <div className="absolute -bottom-1 -right-1 opacity-5 text-purple-500">{s.icon}</div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </div>
  );
}
