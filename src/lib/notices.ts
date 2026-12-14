// Avisos do sino, calculados com dados que o app já tem. Função pura: quem
// chama busca os dados e passa "agora", o que deixa tudo fácil de testar.
import type { NoticeType } from "@/lib/settings";

export interface Notice {
  id: string;
  type: NoticeType;
  title: string;
  text: string;
  /** Rota que o aviso abre ao ser tocado. */
  to: string;
}

export interface NoticeInput {
  now: Date;
  shoes: { id: string; name: string; status: string; usagePercent: number }[];
  weeklyGoalKm?: number | null;
  weeklyKm?: number | null;
  /** Data da última corrida (ms); null se nunca correu. */
  lastRunAt?: number | null;
  /** Treinos da agenda, com data local "AAAA-MM-DD". */
  workouts: { id: number; title: string; plannedDate: string; plannedTime: string | null; status: string }[];
  enabled: Record<NoticeType, boolean>;
}

/** Dias sem correr a partir dos quais o aviso de pausa aparece. */
export const PAUSE_DAYS = 14;

const DAY_MS = 24 * 60 * 60 * 1000;

const localDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const km = (value: number) => value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

export function buildNotices(input: NoticeInput): Notice[] {
  const { now, enabled } = input;
  const notices: Notice[] = [];

  if (enabled.treino) {
    const today = localDate(now);
    const tomorrow = localDate(new Date(now.getTime() + DAY_MS));
    for (const workout of input.workouts) {
      if (workout.status !== "planned") continue;
      const when = workout.plannedDate === today ? "hoje" : workout.plannedDate === tomorrow ? "amanhã" : null;
      if (!when) continue;
      notices.push({
        id: `treino-${workout.id}`,
        type: "treino",
        title: `Treino ${when}`,
        text: `${workout.title}${workout.plannedTime ? ` às ${workout.plannedTime.slice(0, 5)}` : ""}.`,
        to: "/calendario-treinos",
      });
    }
  }

  if (enabled.tenis) {
    for (const shoe of input.shoes) {
      if (shoe.status === "worn") {
        notices.push({ id: `tenis-${shoe.id}`, type: "tenis", title: "Hora de trocar o tênis", text: `${shoe.name} chegou ao limite de uso.`, to: "/tenis" });
      } else if (shoe.status === "attention") {
        notices.push({ id: `tenis-${shoe.id}`, type: "tenis", title: "Tênis perto do limite", text: `${shoe.name} já usou ${Math.round(shoe.usagePercent)}% do limite de km.`, to: "/tenis" });
      }
    }
  }

  // Meta em risco: de quinta-feira em diante, abaixo da metade da meta.
  const goal = input.weeklyGoalKm ?? 0;
  const done = input.weeklyKm ?? 0;
  const weekday = now.getDay(); // 0 = domingo
  if (enabled.meta && goal > 0 && done < goal && (weekday >= 4 || weekday === 0) && done < goal / 2) {
    notices.push({
      id: `meta-${localDate(now)}`,
      type: "meta",
      title: "Meta da semana em risco",
      text: `Faltam ${km(goal - done)} km para a sua meta de ${km(goal)} km.`,
      to: "/",
    });
  }

  // Pausa longa: texto cuidadoso, sem soar como diagnóstico (ACSM: quem
  // volta depois de um tempo parado deve considerar uma avaliação).
  if (enabled.pausa && input.lastRunAt) {
    const days = Math.floor((now.getTime() - input.lastRunAt) / DAY_MS);
    if (days >= PAUSE_DAYS) {
      notices.push({
        id: "pausa",
        type: "pausa",
        title: `Faz ${days} dias que você não corre`,
        text: "Volte com calma, mais leve que antes. Se ficou parado por algum problema de saúde, considere uma avaliação com um profissional antes.",
        to: "/run",
      });
    }
  }

  return notices;
}
