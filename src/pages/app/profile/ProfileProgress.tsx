import { motion } from "framer-motion";
import HelpButton from "@/components/help/HelpButton";
import { BarChart3, Calendar, ChevronRight, Footprints, Moon, PawPrint, Watch, Zap } from "lucide-react";
import type { UserProfile, UserStats } from "@/services/database";
import { getLevelFromXP } from "@/lib/gamification";
import { getPetSpeciesInfo } from "@/lib/pet";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";
import { features } from "@/config/features";

type Props = {
  profile: UserProfile | null;
  stats: UserStats | null;
  onNavigate: (path: string) => void;
  onAdjustGoal: () => void;
};

// Calendário de treinos e "Seu progresso": sono, pet, totais, meta semanal,
// nível e os atalhos para dispositivos, tênis e estatísticas.
export default function ProfileProgress({ profile, stats, onNavigate, onAdjustGoal }: Props) {
  const petSpeciesInfo = getPetSpeciesInfo(profile?.petSpecies);
  const levelInfo = getLevelFromXP(profile?.totalXP || 0);
  const weeklyGoalKm = profile?.weeklyGoalKm ?? 10;
  const weeklyKm = stats?.weeklyTotalKm ?? 0;
  const weeklyProgress = weeklyGoalKm > 0 ? Math.min((weeklyKm / weeklyGoalKm) * 100, 100) : 0;

  return (
    <>
      <section className="px-6 mt-8 lg:px-0">
        <button onClick={() => onNavigate("/calendario-treinos")} className="flex w-full items-center gap-3 rounded-3xl border border-border bg-card p-4 text-left">
          <Calendar className="text-primary" size={22} /><div className="flex-1"><p className="text-sm font-black">Calendário de treinos</p><p className="mt-1 text-xs text-muted-foreground">Planeje suas corridas e acompanhe sua agenda</p></div><ChevronRight size={18} />
        </button>
      </section>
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
            {petSpeciesInfo ? <img src={petSpeciesInfo.image} alt={petSpeciesInfo.label} className="h-full w-full object-contain" /> : <PawPrint className="text-purple-500" size={20} />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Seu pet</p>
            <p className="mt-0.5 truncate font-display text-base font-black">
              {profile?.petName || "Adote seu pet"}
            </p>
          </div>
          <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
        </button>

        <div className="grid grid-cols-2 gap-4">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -3 }}
                className={cn(GLASS_CARD_CLASS, "p-6 relative overflow-hidden")}
            >
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">Total acumulado</p>
                <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black font-display">{stats?.totalKm || "0.0"}</span>
                    <span className="text-xs font-bold text-purple-500">KM</span>
                </div>
            </motion.div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                whileHover={{ y: -3 }}
                className={cn(GLASS_CARD_CLASS, "p-6 relative overflow-hidden")}
            >
                <div className="mb-1 flex items-center gap-1">
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">XP Total</p>
                    <HelpButton topic="xp" className="h-5 w-5" />
                </div>
                <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black font-display">{profile?.totalXP?.toLocaleString("pt-BR") || "0"}</span>
                    <span className="text-xs font-bold text-orange-500 uppercase">XP</span>
                </div>
            </motion.div>
        </div>

        {/* Metas e nivel: duas barras de progresso, um card so */}
        <div className={cn(GLASS_CARD_CLASS, "mt-4 p-5")}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Meta semanal</p>
              <h3 className="mt-1 font-display text-xl font-black">
                {weeklyKm.toFixed(1)} / {weeklyGoalKm.toFixed(1)} km
              </h3>
            </div>
            <Zap size={20} className="text-purple-500" />
          </div>
          <div className="mt-3 h-3 rounded-full bg-background/80 p-1 border border-border">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${weeklyProgress}%` }}
              className="h-full rounded-full bg-purple-500"
            />
          </div>
          <button
            onClick={onAdjustGoal}
            className="mt-3 text-[10px] font-black uppercase tracking-widest text-purple-400"
          >
            Ajustar meta
          </button>

          <div className="my-5 border-t border-border" />

          <div className="flex items-center justify-between">
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Nível</p>
            <span className="text-xs font-black text-purple-500 uppercase">{levelInfo.currentLevel} → {levelInfo.nextLevel}</span>
          </div>
          <div className="mt-3 h-3 rounded-full bg-background/80 p-1 border border-border">
            <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${levelInfo.progress}%` }}
                className="h-full rounded-full bg-gradient-to-r from-purple-600 to-purple-400"
            />
          </div>
          <p className="mt-3 text-[10px] font-bold text-muted-foreground/70">
            {levelInfo.xpToNext > 0
              ? `Faltam ${levelInfo.xpToNext.toLocaleString("pt-BR")} XP para se tornar ${levelInfo.nextLevel.toUpperCase()}`
              : "Você atingiu o nível máximo!"}
          </p>
        </div>

        {features.healthConnectRuns && (
          <button onClick={() => onNavigate("/dispositivos")} className="mt-4 flex w-full items-center gap-4 rounded-3xl border border-border bg-card p-5 text-left">
            <Watch size={24} className="shrink-0 text-purple-500" />
            <div className="flex-1"><h3 className="font-display text-xl font-black">Dispositivos conectados</h3><p className="mt-1 text-xs text-muted-foreground">Conectar Health Connect e importar corridas do relógio.</p></div>
            <ChevronRight size={20} className="text-muted-foreground" />
          </button>
        )}
        {/* Entrada: status completo, mesmo padrao visual de linha com chevron */}
        <button onClick={() => onNavigate("/tenis")} className="mt-4 flex w-full items-center gap-4 rounded-3xl border border-border bg-card p-5 text-left">
          <Footprints size={24} className="shrink-0 text-purple-500" />
          <div className="flex-1"><h3 className="font-display text-xl font-black">Meus tênis</h3><p className="mt-1 text-xs text-muted-foreground">Quilometragem, desgaste e tênis usados nas corridas.</p></div>
          <ChevronRight size={20} className="text-muted-foreground" />
        </button>
        <div className="mt-4">
          <button
            onClick={() => onNavigate("/stats")}
            className="bg-card border border-border w-full rounded-3xl p-5 text-left transition active:scale-[0.98]"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Status completo</p>
                <h3 className="mt-1 font-display text-xl font-black">Informacoes da corrida</h3>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Ritmo medio, melhor corrida, sequencia, calorias e progresso semanal.
                </p>
              </div>
              <div className="bg-purple-600 text-white flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
                <BarChart3 size={22} />
              </div>
            </div>
          </button>
        </div>
      </section>
    </>
  );
}
