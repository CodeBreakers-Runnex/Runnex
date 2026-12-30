import { useEffect, useMemo, useState } from "react";
import { getGlobalRanking } from "@/services/database";
import type { UserProfile } from "@/types";

const RANKING_STEP = 100;
const RANKING_CAP = 500;

// Ranking global, carregado em páginas de 100 (até 500) quando `active`.
export function useRanking(active: boolean, userUid: string | undefined) {
  const [limit, setLimit] = useState(RANKING_STEP);
  const [ranking, setRanking] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;

    const loadRanking = async () => {
      setLoading(true);
      try {
        const data = await getGlobalRanking(limit);
        if (!cancelled) setRanking(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadRanking();
    return () => {
      cancelled = true;
    };
  }, [active, limit]);

  const userPosition = useMemo(() => {
    if (!userUid) return null;
    const index = ranking.findIndex((item) => item.uid === userUid);
    return index >= 0 ? index + 1 : null;
  }, [ranking, userUid]);

  return {
    ranking,
    loading,
    userPosition,
    canLoadMore: ranking.length > 0 && limit < RANKING_CAP,
    loadMore: () => setLimit((value) => Math.min(value + RANKING_STEP, RANKING_CAP)),
  };
}
