import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { BarChart3, ChevronRight, Footprints, Moon, PawPrint, Watch, Zap } from "lucide-react";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";
import { features } from "@/config/features";
import type { getLevelFromXP } from "@/lib/gamification";

type Props = {
  totalKm: number | string | undefined;
  totalXP: number | undefined;
  weeklyKm: number;
  weeklyGoalKm: number;
  levelInfo: ReturnType<typeof getLevelFromXP>;
  petName?: string | null;
  petEmoji?: string;
  onNavigate: (path: string) => void;
  onEditGoal: () => void;
};

// Linha de navegação com ícone, título, descrição e chevron.
const LinkRow = ({ icon, title, description, onClick }: { icon: ReactNode; title: string; description: string; onClick: () => void }) => (
  <button onClick={onClick} className="mt-4 flex w-full items-center gap-4 rounded-3xl border border-border bg-card p-5 text-left">
    {icon}
    <div className="flex-1"><h3 className="font-display text-xl font-black">{title}</h3><p className="mt-1 text-xs text-muted-foreground">{description}</p></div>
    <ChevronRight size={20} className="text-muted-foreground" />
  </button>
);

const ProgressBar = ({ percent, className }: { percent: number; className: string }) => (
  <div className="mt-3 h-3 rounded-full bg-background/80 p-1 border border-border">
    <motion.div initial={{ width: 0 }} animate={{ width: `${percent}%` }} className={cn("h-full rounded-full", className)} />
  </div>
);

const ProfileProgress = ({ totalKm, totalXP, weeklyKm, weeklyGoalKm, levelInfo, petName, petEmoji, onNavigate, onEditGoal }: Props) => {
  const weeklyProgress = weeklyGoalKm > 0 ? Math.min((weeklyKm / weeklyGoalKm) * 100, 100) : 0;
  return (
    <section className="px-6 mt-10 lg:px-0">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-display font-black text-sm tracking-tighter">SEU PROGRESSO</h3>
      </div>

      {features.sleep && (
        <button onClick={() => onNavigate("/sono")} className="mb-4 flex w-full items-center gap-3 rounded-3xl border border-border bg-card/80 p-4 text-left transition hover:bg-secondary">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Moon size={22} /></div>
          <div className="flex-1"><p className="text-sm font-black">Sono e recuperação</p><p className="mt-1 text-xs text-muted-foreground">Acompanhe seu descanso junto aos treinos</p></div>
          <ChevronRight size={18} className="text-muted-foreground" />
        </button>
      )}

      <button
        onClick={() => onNavigate("/pet")}
        className="mb-4 flex w-full items-center gap-3 rounded-3xl bg-card border border-border p-4 text-left active:scale-[0.98] transition-transform"
      >
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-purple-500/10 border border-purple-500/20 text-2xl">
          {petEmoji || <PawPrint className="text-purple-500" size={20} />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Seu pet</p>
          <p className="mt-0.5 truncate font-display text-base font-black">{petName || "Adote seu pet"}</p>
        </div>
        <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
      </button>

      <div className="grid grid-cols-2 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -3 }} className={cn(GLASS_CARD_CLASS, "p-6 relative overflow-hidden")}>
          <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">Total acumulado</p>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-black font-display">{totalKm || "0.0"}</span>
            <span className="text-xs font-bold text-purple-500">KM</span>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} whileHover={{ y: -3 }} className={cn(GLASS_CARD_CLASS, "p-6 relative overflow-hidden")}>
          <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">XP Total</p>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-black font-display">{totalXP?.toLocaleString("pt-BR") || "0"}</span>
            <span className="text-xs font-bold text-orange-500 uppercase">XP</span>
          </div>
        </motion.div>
      </div>

      {/* Metas e nivel: duas barras de progresso, um card so */}
      <div className={cn(GLASS_CARD_CLASS, "mt-4 p-5")}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Meta semanal</p>
            <h3 className="mt-1 font-display text-xl font-black">{weeklyKm.toFixed(1)} / {weeklyGoalKm.toFixed(1)} km</h3>
          </div>
          <Zap size={20} className="text-purple-500" />
        </div>
        <ProgressBar percent={weeklyProgress} className="bg-purple-500" />
        <button onClick={onEditGoal} className="mt-3 text-[10px] font-black uppercase tracking-widest text-purple-400">Ajustar meta</button>

        <div className="my-5 border-t border-border" />

        <div className="flex items-center justify-between">
          <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Nível</p>
          <span className="text-xs font-black text-purple-500 uppercase">{levelInfo.currentLevel} → {levelInfo.nextLevel}</span>
        </div>
        <ProgressBar percent={levelInfo.progress} className="bg-gradient-to-r from-purple-600 to-purple-400" />
        <p className="mt-3 text-[10px] font-bold text-muted-foreground/70">
          {levelInfo.xpToNext > 0
            ? `Faltam ${levelInfo.xpToNext.toLocaleString("pt-BR")} XP para se tornar ${levelInfo.nextLevel.toUpperCase()}`
            : "Você atingiu o nível máximo!"}
        </p>
      </div>

      {features.healthConnectRuns && (
        <LinkRow icon={<Watch size={24} className="shrink-0 text-purple-500" />} title="Dispositivos conectados" description="Conectar Health Connect e importar corridas do relógio." onClick={() => onNavigate("/dispositivos")} />
      )}
      <LinkRow icon={<Footprints size={24} className="shrink-0 text-purple-500" />} title="Meus tênis" description="Quilometragem, desgaste e tênis usados nas corridas." onClick={() => onNavigate("/tenis")} />
      <div className="mt-4">
        <button onClick={() => onNavigate("/stats")} className="bg-card border border-border w-full rounded-3xl p-5 text-left transition active:scale-[0.98]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Status completo</p>
              <h3 className="mt-1 font-display text-xl font-black">Informacoes da corrida</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Ritmo medio, melhor corrida, sequencia, calorias e progresso semanal.</p>
            </div>
            <div className="bg-purple-600 text-white flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
              <BarChart3 size={22} />
            </div>
          </div>
        </button>
      </div>
    </section>
  );
};

export default ProfileProgress;
