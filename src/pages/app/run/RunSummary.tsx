// Tela de conclusão: aparece quando a corrida termina, no lugar do antigo
// toast "Corrida salva". Mostra o que foi feito e o que a corrida rendeu.
import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, CloudOff, Coins, Flame, Footprints, Sparkles, Timer, TrendingUp } from "lucide-react";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { getLevelFromXP } from "@/lib/gamification";
import { cn } from "@/lib/utils";

export interface RunSummaryData {
  distanceKm: number;
  time: string;
  pace: string;
  calories: number;
  /** Salva só no celular: será enviada quando a internet voltar. */
  pending?: boolean;
  /** XP e RunCoins; ausentes se o XP não pôde ser aplicado. */
  xpGained?: number;
  coinsCredited?: number;
  totalXp?: number | null;
  workoutTitle?: string | null;
  notices?: string[];
}

export default function RunSummary({ data, onDone }: { data: RunSummaryData; onDone: () => void }) {
  const reduceMotion = useReducedMotion();
  const hasXp = !data.pending && data.xpGained != null && data.totalXp != null;
  const before = hasXp ? getLevelFromXP(Math.max(0, data.totalXp! - data.xpGained!)) : null;
  const after = hasXp ? getLevelFromXP(data.totalXp!) : null;
  const leveledUp = Boolean(before && after && before.currentLevel !== after.currentLevel);
  const enter = (delay: number) =>
    reduceMotion ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { delay, duration: 0.4 } };

  const stats = [
    { icon: Footprints, label: "Distância", value: `${data.distanceKm.toFixed(2)} km` },
    { icon: Timer, label: "Tempo", value: data.time },
    { icon: TrendingUp, label: "Ritmo médio", value: `${data.pace} /km` },
    { icon: Flame, label: "Calorias (estim.)", value: `${data.calories} kcal` },
  ];

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="run-summary-title" className="fixed inset-0 z-[1300] overflow-y-auto bg-background safe-top">
      <div className="mx-auto flex min-h-full w-full max-w-md flex-col gap-5 px-5 pb-8 pt-10">
        <motion.div {...enter(0)} className="flex flex-col items-center text-center">
          <motion.div
            initial={reduceMotion ? false : { scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 16 }}
            className="mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-primary/15 text-primary"
          >
            {data.pending ? <CloudOff className="h-10 w-10" /> : <CheckCircle2 className="h-10 w-10" />}
          </motion.div>
          <h1 id="run-summary-title" className="text-2xl font-black">Corrida concluída!</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {data.pending ? "Ficou guardada no celular e será enviada quando a internet voltar." : data.workoutTitle ? `Treino "${data.workoutTitle}" feito.` : "Mandou bem. Cada quilômetro conta."}
          </p>
        </motion.div>

        <motion.div {...enter(0.1)} className="grid grid-cols-2 gap-3">
          {stats.map(({ icon: Icon, label, value }) => (
            <div key={label} className={cn(GLASS_CARD_CLASS, "p-4")}>
              <Icon className="mb-2 h-4 w-4 text-primary" aria-hidden />
              <p className="text-xl font-bold tabular-nums">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          ))}
        </motion.div>

        {hasXp && after && (
          <motion.div {...enter(0.2)} className={cn(GLASS_CARD_CLASS, "space-y-3 p-4")}>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-bold"><Sparkles className="h-4 w-4 text-primary" aria-hidden />+{data.xpGained} XP</span>
              {data.coinsCredited ? <span className="flex items-center gap-1 text-sm font-semibold"><Coins className="h-4 w-4 text-amber-400" aria-hidden />+{data.coinsCredited} RunCoins</span> : null}
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                <span>{after.currentLevel}</span>
                <span>{after.xpToNext > 0 ? `${after.xpToNext} XP para ${after.nextLevel}` : "Nível máximo"}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Progresso do nível" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(after.progress)}>
                <motion.div
                  className="h-full rounded-full bg-primary"
                  initial={{ width: reduceMotion || leveledUp ? `${after.progress}%` : `${before!.progress}%` }}
                  animate={{ width: `${after.progress}%` }}
                  transition={{ delay: 0.4, duration: 0.9, ease: "easeOut" }}
                />
              </div>
            </div>
            {leveledUp && <p className="text-sm font-bold text-primary">Subiu de nível: {after.currentLevel}!</p>}
          </motion.div>
        )}

        {data.notices?.map((notice) => (
          <motion.p key={notice} {...enter(0.3)} className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
            {notice}
          </motion.p>
        ))}

        <button
          type="button"
          onClick={onDone}
          autoFocus
          className="mt-auto w-full rounded-xl bg-purple-600 py-4 text-sm font-black uppercase tracking-widest text-white transition hover:bg-purple-700"
        >
          Concluir
        </button>
      </div>
    </div>
  );
}
