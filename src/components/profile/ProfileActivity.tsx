import { motion } from "framer-motion";
import { Calendar } from "lucide-react";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";
import { ACHIEVEMENTS } from "@/lib/achievements";
import { toDateSafe } from "@/lib/feed-utils";
import RunHistoryRow from "@/components/RunHistoryRow";
import type { UserProfile, UserStats } from "@/services/database";
import type { FeedActivity } from "@/types";

function formatRunHistoryDate(activity: FeedActivity) {
  const date = toDateSafe(activity.timestamp) ?? (
    typeof activity.createdAtMs === "number" ? new Date(activity.createdAtMs) : null
  );
  if (!date) return "Sem data";
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "2-digit" });
}

export const ProfileAchievements = ({ stats, profile, onSeeAll }: { stats: UserStats | null; profile: UserProfile | null; onSeeAll: () => void }) => (
  <section className="mt-10 lg:col-span-2">
    <div className="px-6 flex items-center justify-between mb-4">
      <h3 className="font-display font-black text-sm tracking-tighter">CONQUISTAS</h3>
      <button onClick={onSeeAll} className="text-[10px] font-black text-purple-500">VER TODAS</button>
    </div>
    <div className="flex gap-4 overflow-x-auto no-scrollbar px-6">
      {ACHIEVEMENTS.map((achievement, i) => {
        const unlocked = stats ? achievement.unlocked(stats, profile) : false;
        return (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: i * 0.08 }}
            whileHover={{ y: -4, scale: 1.02 }}
            className={cn(GLASS_CARD_CLASS, "min-w-[150px] p-5 flex flex-col items-center gap-3", !unlocked && "opacity-45")}
          >
            <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/15 flex items-center justify-center text-purple-500 shadow-[0_0_18px_rgba(147,51,234,0.14)]">
              <achievement.icon size={20} />
            </div>
            <div className="text-center">
              <p className="text-[10px] font-black leading-tight uppercase">{achievement.name}</p>
              <p className="text-[8px] font-bold text-muted-foreground/70 mt-1">{stats ? achievement.detail(stats, profile) : "Carregando..."}</p>
            </div>
          </motion.div>
        );
      })}
    </div>
  </section>
);

export const ProfileRunHistory = ({ runs }: { runs: FeedActivity[] }) => (
  <section className="px-6 mt-10 lg:col-start-2 lg:row-start-1 lg:mt-8 lg:px-0">
    <div className="flex items-center justify-between mb-4">
      <h3 className="font-display font-black text-sm tracking-tighter">HISTÓRICO</h3>
      <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{runs.length} corridas</span>
    </div>
    <div className="space-y-3">
      {runs.length === 0 ? (
        <div className={cn(GLASS_CARD_CLASS, "p-8 text-center")}>
          <Calendar size={32} className="mx-auto text-muted-foreground/50" />
          <p className="mt-4 text-xs font-black uppercase tracking-[0.18em] text-muted-foreground">Nenhuma corrida no histórico</p>
        </div>
      ) : (
        runs.map((run) => <RunHistoryRow key={run.id} run={run} dateLabel={formatRunHistoryDate(run)} />)
      )}
    </div>
  </section>
);
