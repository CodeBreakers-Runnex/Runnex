// Busca o que os avisos do sino precisam e monta a lista. Cada fonte falha
// sozinha: sem tênis, por exemplo, os outros avisos continuam aparecendo.
import { useCallback, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { getUserProfile, getUserStats } from "@/services/database";
import { getShoes } from "@/services/shoesApi";
import { getWorkouts } from "@/services/trainingApi";
import { buildNotices, type Notice, type NoticeInput } from "@/lib/notices";
import { getStoredSettings } from "@/lib/settings";

const isoDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** Dados dos avisos (sem as preferências). Também usado pelas notificações do celular. */
export async function loadNoticeData(uid: string, now = new Date()): Promise<Omit<NoticeInput, "enabled">> {
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const [profile, stats, shoes, workouts] = await Promise.all([
    getUserProfile(uid).catch(() => null),
    getUserStats(uid).catch(() => null),
    getShoes().catch(() => []),
    getWorkouts(isoDay(now), isoDay(tomorrow)).catch(() => []),
  ]);
  return {
    now,
    shoes,
    weeklyGoalKm: profile?.weeklyGoalKm ?? null,
    weeklyKm: stats?.weeklyTotalKm ?? null,
    lastRunAt: stats?.lastActivity?.createdAtMs ?? null,
    workouts,
  };
}

export function useNotices(user: User | null) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const uid = user?.uid;

  const load = useCallback(async (): Promise<Notice[]> => {
    if (!uid) return [];
    return buildNotices({ ...(await loadNoticeData(uid)), enabled: getStoredSettings().notices });
  }, [uid]);

  useEffect(() => {
    let alive = true;
    // Descarta a resposta se a conta mudou no meio do caminho.
    void load().then((list) => { if (alive) setNotices(list); });
    return () => { alive = false; };
  }, [load]);

  const refresh = useCallback(async () => setNotices(await load()), [load]);

  return { notices, refresh };
}
