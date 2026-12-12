import { motion } from "framer-motion";
import { Search, TrendingUp, Users, Zap } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import SafeAvatar from "@/components/SafeAvatar";
import { toDateSafe } from "@/lib/feed-utils";
import type { FeedActivity } from "@/types";
import type { FeedAthlete } from "@/hooks/useFeed";

const ROW_CLASS = "flex items-center gap-4 bg-card border border-border rounded-2xl px-4 py-3";
const ROW_MOTION = { layout: true, initial: { opacity: 0, x: -10 }, animate: { opacity: 1, x: 0 } } as const;

const SectionTitle = ({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) => (
  <div className="flex items-center gap-2 mb-4">
    {icon}
    <h3 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{children}</h3>
  </div>
);

type Props = { query: string; athletes: FeedAthlete[]; activities: FeedActivity[] };

// Resultado da busca do Feed: atletas e atividades cujo nome bate com a busca.
export default function FeedSearchResults({ query, athletes, activities }: Props) {
  return (
    <motion.div
      key="search-results"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      className="px-5 pt-6 space-y-6"
    >
      {athletes.length > 0 && (
        <div>
          <SectionTitle icon={<Users size={14} className="text-purple-500" />}>Atletas</SectionTitle>
          <div className="space-y-2">
            {athletes.map((athlete) => (
              <motion.div key={athlete.id} {...ROW_MOTION} className={ROW_CLASS}>
                <div className="w-11 h-11 rounded-full bg-secondary border border-input overflow-hidden flex items-center justify-center flex-shrink-0">
                  <SafeAvatar src={athlete.avatar} name={athlete.name} className="h-full w-full" fallbackClassName="text-xs font-bold text-purple-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate">{athlete.name}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {athlete.runs} {athlete.runs === 1 ? "corrida" : "corridas"} · {athlete.totalKm} km
                  </p>
                </div>
                <div className="w-7 h-7 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center flex-shrink-0">
                  <TrendingUp size={12} className="text-purple-400" />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {activities.length > 0 && (
        <div>
          <SectionTitle icon={<Zap size={14} className="text-purple-500" />}>Atividades ({activities.length})</SectionTitle>
          <div className="space-y-3">
            {activities.map((item) => {
              const date = toDateSafe(item.timestamp);
              return (
                <motion.div key={item.id} {...ROW_MOTION} className={ROW_CLASS}>
                  <div className="w-10 h-10 rounded-full bg-secondary border border-input overflow-hidden flex items-center justify-center flex-shrink-0">
                    <SafeAvatar src={item.userAvatar} name={item.userName || "Atleta"} className="h-full w-full" fallbackClassName="text-[10px] font-bold text-purple-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm truncate">{item.userName}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {Number(item.distance).toFixed(2)} km · {item.pace}/km · {item.time}
                    </p>
                    {date && (
                      <p className="text-[9px] text-muted-foreground/70 mt-0.5">
                        {format(date, "d MMM yyyy · HH:mm", { locale: ptBR })}
                      </p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-display font-black text-base text-purple-400">{Number(item.distance).toFixed(1)}</p>
                    <p className="text-[8px] text-muted-foreground/70 uppercase">km</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {athletes.length === 0 && activities.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
          <Search size={32} className="text-muted-foreground/50" />
          <p className="font-black text-muted-foreground uppercase tracking-widest text-xs">
            Nenhum resultado para "{query}"
          </p>
        </div>
      )}
    </motion.div>
  );
}
