import { useCallback, useEffect, useMemo, useState } from "react";
import type { User } from "firebase/auth";
import { toast } from "sonner";
import { getUserStats, loadMoreActivities, subscribeToFeed, toggleLike } from "@/services/database";
import type { FeedActivity } from "@/types";

const FEED_LIMIT = 10;

export type FeedStats = { totalKm: string; runsCount: number; totalTime: string };

export type FeedAthlete = { id: string; name: string; avatar: string | null | undefined; runs: number; totalKm: string };

// Até 6 outros corredores que aparecem no feed, com corridas e km somados.
export function athletesFromActivities(activities: FeedActivity[], userUid: string | undefined): FeedAthlete[] {
  const seen = new Set<string>();
  return activities
    .filter((a) => { if (a.userId === userUid || seen.has(a.userId)) return false; seen.add(a.userId); return true; })
    .slice(0, 6)
    .map((a) => ({
      id: a.userId, name: a.userName, avatar: a.userAvatar,
      runs: activities.filter((x) => x.userId === a.userId).length,
      totalKm: activities.filter((x) => x.userId === a.userId).reduce((sum, x) => sum + Number(x.distance || 0), 0).toFixed(1),
    }));
}

// Feed ao vivo (10 mais recentes) + páginas antigas, estatísticas do usuário,
// curtidas e o aviso de curtidas novas do sino.
export function useFeed(user: User | null) {
  const [liveActivities, setLiveActivities] = useState<FeedActivity[]>([]);
  const [moreActivities, setMoreActivities] = useState<FeedActivity[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<FeedStats>({ totalKm: "0.0", runsCount: 0, totalTime: "0m" });
  const [lastSeenLikes, setLastSeenLikes] = useState(0);

  // Merge live + older, deduplicate by id
  const activities = useMemo(() => {
    const seen = new Set<string>();
    return [...liveActivities, ...moreActivities].filter((a) => {
      if (seen.has(a.id)) return false;
      seen.add(a.id);
      return true;
    });
  }, [liveActivities, moreActivities]);

  const userLikeCount = useMemo(
    () => activities.filter((a) => a.userId === user?.uid).reduce((sum, a) => sum + (a.likes?.length || 0), 0),
    [activities, user?.uid]
  );

  const athletes = useMemo(() => athletesFromActivities(activities, user?.uid), [activities, user?.uid]);

  useEffect(() => {
    if (!user) return;
    const stored = parseInt(localStorage.getItem(`veloxy_lastlikes_${user.uid}`) || "0");
    setLastSeenLikes(stored);
    getUserStats(user.uid).then((s) =>
      setStats({ totalKm: s.totalKm, runsCount: s.runsCount, totalTime: s.totalTime })
    );
  }, [user]);

  useEffect(() => {
    const unsub = subscribeToFeed((data) => {
      setLiveActivities(data);
      setLoading(false);
    }, FEED_LIMIT);
    return () => unsub();
  }, []);

  const markLikesSeen = () => {
    if (!user) return;
    localStorage.setItem(`veloxy_lastlikes_${user.uid}`, userLikeCount.toString());
    setLastSeenLikes(userLikeCount);
    if (userLikeCount > 0) {
      toast.success(`❤️ Suas atividades têm ${userLikeCount} curtida${userLikeCount !== 1 ? 's' : ''} no total!`);
    } else {
      toast.info("Nenhuma curtida ainda. Vai correr! 🏃");
    }
  };

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    const lastItem = activities[activities.length - 1];
    if (!lastItem?.id) return;
    setLoadingMore(true);
    try {
      const more = await loadMoreActivities(lastItem.id, FEED_LIMIT);
      if (more.length < FEED_LIMIT) setHasMore(false);
      setMoreActivities((prev) => [...prev, ...more]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingMore(false);
    }
  };

  const refresh = useCallback(async () => {
    setMoreActivities([]);
    setHasMore(true);
    if (user) {
      await getUserStats(user.uid).then((s) =>
        setStats({ totalKm: s.totalKm, runsCount: s.runsCount, totalTime: s.totalTime })
      );
    }
    toast.success("Feed atualizado!");
  }, [user]);

  const like = useCallback(async (activityId: string, likes: string[] = []) => {
    if (!user) return;
    const isLiked = likes.includes(user.uid);
    try { await toggleLike(activityId, user.uid, isLiked); }
    catch (e) { console.error(e); }
  }, [user]);

  return {
    activities,
    athletes,
    loading,
    loadingMore,
    hasMore,
    stats,
    hasNewLikes: userLikeCount > lastSeenLikes,
    markLikesSeen,
    loadMore,
    refresh,
    like,
  };
}
