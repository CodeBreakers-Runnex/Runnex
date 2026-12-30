// Quando cada aviso vira notificação do celular. Função pura: recebe os
// mesmos dados do sino e devolve o que agendar e a que horas.
import { PAUSE_DAYS, buildNotices, type NoticeInput } from "@/lib/notices";

export interface PlannedNotification {
  /** Chave estável: a mesma situação não é avisada duas vezes. */
  key: string;
  /** Id numérico que o Android exige, derivado da chave. */
  id: number;
  title: string;
  body: string;
  at: Date;
  to: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Hash simples e estável da chave para um inteiro positivo de 31 bits. */
export function notificationId(key: string): number {
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) | 0;
  return (hash & 0x7fffffff) || 1;
}

const at = (base: Date, hours: number, minutes = 0) => {
  const date = new Date(base);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

/** Próximo horário "hh:mm" depois de agora (hoje ou amanhã). */
const nextAt = (now: Date, hours: number) => {
  const today = at(now, hours);
  return today > now ? today : new Date(today.getTime() + DAY_MS);
};

const parseDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export function planPhoneNotifications(input: NoticeInput): PlannedNotification[] {
  const { now, enabled } = input;
  const plan: Omit<PlannedNotification, "id">[] = [];

  // Treino: 1 hora antes do horário marcado; sem horário, às 8h do dia.
  if (enabled.treino) {
    for (const workout of input.workouts) {
      if (workout.status !== "planned") continue;
      const day = parseDate(workout.plannedDate);
      const [h, m] = (workout.plannedTime ?? "").split(":").map(Number);
      const when = workout.plannedTime ? new Date(at(day, h, m).getTime() - 60 * 60 * 1000) : at(day, 8);
      if (when <= now) continue;
      plan.push({
        key: `treino-${workout.id}-${workout.plannedDate}-${workout.plannedTime ?? ""}`,
        title: workout.plannedTime ? `Treino às ${workout.plannedTime.slice(0, 5)}` : "Treino hoje",
        body: workout.title,
        at: when,
        to: "/calendario-treinos",
      });
    }
  }

  // Tênis e meta: o que o sino já mostra agora, avisado uma vez no próximo
  // horário fixo (9h para tênis, 18h para a meta).
  const current = buildNotices({ ...input, enabled: { ...enabled, treino: false, pausa: false } });
  for (const notice of current) {
    if (notice.type === "tenis") {
      const status = notice.title.includes("trocar") ? "gasto" : "atencao";
      plan.push({ key: `${notice.id}-${status}`, title: notice.title, body: notice.text, at: nextAt(now, 9), to: notice.to });
    } else if (notice.type === "meta") {
      plan.push({ key: notice.id, title: notice.title, body: notice.text, at: nextAt(now, 18), to: notice.to });
    }
  }

  // Pausa: agenda para o dia em que completa 14 dias sem correr, às 9h. Se
  // a pessoa correr antes, a próxima sincronização troca a data.
  if (enabled.pausa && input.lastRunAt) {
    const when = at(new Date(input.lastRunAt + PAUSE_DAYS * DAY_MS), 9);
    if (when > now) {
      plan.push({
        key: `pausa-${input.lastRunAt}`,
        title: `Faz ${PAUSE_DAYS} dias que você não corre`,
        body: "Volte com calma, mais leve que antes. Se ficou parado por algum problema de saúde, considere uma avaliação com um profissional antes.",
        at: when,
        to: "/run",
      });
    }
  }

  return plan.map((item) => ({ ...item, id: notificationId(item.key) }));
}
