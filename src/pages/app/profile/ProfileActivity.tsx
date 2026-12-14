import { motion } from "framer-motion";
import { Calendar } from "lucide-react";
import type { UserProfile, UserStats } from "@/services/database";
import type { FeedActivity } from "@/types";
import { ACHIEVEMENTS } from "@/lib/achievements";
import { toDateSafe } from "@/lib/feed-utils";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";
import RunHistoryRow from "@/components/RunHistoryRow";

function formatRunHistoryDate(activity: FeedActivity) {
  const date = toDateSafe(activity.timestamp) ?? (
    typeof activity.createdAtMs === "number" ? new Date(activity.createdAtMs) : null
  );
  if (!date) return "Sem data";
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "2-digit" });
}

function getRealAchievements(stats: UserStats | null, profile: UserProfile | null) {
  return ACHIEVEMENTS.map((achievement) => ({
    icon: <achievement.icon size={20} />,
    name: achievement.name,
    detail: stats ? achievement.detail(stats, profile) : "Carregando...",
    unlocked: stats ? achievement.unlocked(stats, profile) : false,
  }));
}

// Faixa de conquistas (largura total no desktop).
export function ProfileAchievements({ profile, stats, onSeeAll }: { profile: UserProfile | null; stats: UserStats | null; onSeeAll: () => void }) {
  const realAchievements = getRealAchievements(stats, profile);
  return (
      <section className="mt-10 lg:col-span-2">
          <div className="px-6 flex items-center justify-between mb-4">
            <h3 className="font-display font-black text-sm tracking-tighter">CONQUISTAS</h3>
            <button onClick={onSeeAll} className="text-[10px] font-black text-purple-500">VER TODAS</button>
          </div>
          <div className="flex gap-4 overflow-x-auto no-scrollbar px-6">
              {realAchievements.map((a, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: i * 0.08 }}
                  whileHover={{ y: -4, scale: 1.02 }}
                  className={cn(GLASS_CARD_CLASS, "min-w-[150px] p-5 flex flex-col items-center gap-3", !a.unlocked && "opacity-45")}
                >
                    <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/15 flex items-center justify-center text-purple-500 shadow-[0_0_18px_rgba(147,51,234,0.14)]">
                        {a.icon}
                    </div>
                    <div className="text-center">
                        <p className="text-[10px] font-black leading-tight uppercase">{a.name}</p>
                        <p className="text-[8px] font-bold text-muted-foreground/70 mt-1">{a.detail}</p>
                    </div>
                </motion.div>
              ))}
          </div>
      </section>
  );
}

// Histórico das últimas corridas (coluna da direita no desktop).
export function ProfileRunHistory({ runHistory }: { runHistory: FeedActivity[] }) {
  return (
      <section className="px-6 mt-10 lg:col-start-2 lg:row-start-1 lg:mt-8 lg:px-0">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-black text-sm tracking-tighter">HISTÓRICO</h3>
          <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
            {runHistory.length} corridas
          </span>
        </div>
        <div className="space-y-3">
          {runHistory.length === 0 ? (
            <div className={cn(GLASS_CARD_CLASS, "p-8 text-center")}>
              <Calendar size={32} className="mx-auto text-muted-foreground/50" />
              <p className="mt-4 text-xs font-black uppercase tracking-[0.18em] text-muted-foreground">Nenhuma corrida no histórico</p>
            </div>
          ) : (
            runHistory.map((run) => (
              <RunHistoryRow key={run.id} run={run} dateLabel={formatRunHistoryDate(run)} />
            ))
          )}
        </div>
      </section>
  );
}
