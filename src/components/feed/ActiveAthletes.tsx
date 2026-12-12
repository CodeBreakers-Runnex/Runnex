import { motion } from "framer-motion";
import { Users } from "lucide-react";
import SafeAvatar from "@/components/SafeAvatar";
import type { FeedAthlete } from "@/hooks/useFeed";

// Faixa "Atletas ativos"; tocar num atleta busca pelo nome dele.
export default function ActiveAthletes({ athletes, onSelect }: { athletes: FeedAthlete[]; onSelect: (name: string) => void }) {
  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6">
      <div className="px-6 flex items-center gap-2 mb-3">
        <Users size={14} className="text-purple-500" />
        <h3 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Atletas Ativos</h3>
      </div>
      <div className="flex gap-3 overflow-x-auto no-scrollbar px-6 pb-1">
        {athletes.map((athlete, i) => (
          <motion.button
            key={athlete.id}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.06 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onSelect(athlete.name)}
            className="flex flex-col items-center gap-1.5 min-w-[68px]"
          >
            <div className="w-14 h-14 rounded-2xl bg-card border border-border overflow-hidden flex items-center justify-center relative">
              <SafeAvatar src={athlete.avatar} name={athlete.name} className="h-full w-full" fallbackClassName="text-sm font-black text-purple-500" />
              <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 bg-purple-600 rounded-full text-[7px] font-black text-white px-1.5 py-0.5 whitespace-nowrap">
                {athlete.totalKm}km
              </div>
            </div>
            <span className="text-[9px] font-bold text-muted-foreground text-center truncate w-full">
              {athlete.name.split(" ")[0]}
            </span>
          </motion.button>
        ))}
      </div>
    </motion.section>
  );
}
