import { motion } from "framer-motion";
import { Maximize2 } from "lucide-react";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";

type Props = { distance: number; time: string; pace: string; speed: string; isRunning: boolean; onExpand: () => void };

const RunStatsCard = ({ distance, time, pace, speed, isRunning, onExpand }: Props) => (
  <section className="px-4 pt-3">
    <motion.div
      layout
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.14 }}
      className={cn(GLASS_CARD_CLASS, "relative px-4 py-3")}
    >
      <button
        type="button"
        onClick={onExpand}
        aria-label="Expandir números"
        className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-xl text-muted-foreground transition-transform active:scale-95"
      >
        <Maximize2 size={20} />
      </button>
      <div className="text-center mb-3">
        <motion.p
          key={isRunning ? "running" : "idle"}
          initial={{ scale: 0.8 }}
          animate={{ scale: [0.96, 1.03, 1] }}
          transition={{ duration: 0.32 }}
          className="text-5xl font-display font-black text-purple-500 tracking-tighter drop-shadow-[0_0_24px_rgba(168,85,247,0.35)]"
        >
          {distance.toFixed(2)}
        </motion.p>
        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] mt-1">DISTÂNCIA TOTAL (KM)</p>
      </div>

      <div className="grid grid-cols-3 divide-x divide-border">
        {[["Tempo", time], ["Ritmo", pace], ["Velocidade", speed]].map(([label, value]) => (
          <div key={label} className="text-center">
            <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest mb-1">{label}</p>
            <p className="font-display font-black text-lg">{value}</p>
          </div>
        ))}
      </div>
    </motion.div>
  </section>
);

export default RunStatsCard;
