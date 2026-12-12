import { useCallback, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { toast } from "sonner";
import { createUserProfile, getUserActivities, getUserProfile, getUserStats, type UserProfile, type UserStats } from "@/services/database";
import type { FeedActivity } from "@/types";

// Perfil, estatísticas e as últimas 20 corridas do usuário logado.
export function useProfileData(user: User | null) {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [runHistory, setRunHistory] = useState<FeedActivity[]>([]);

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const [userStats, userProfile, history] = await Promise.all([
        getUserStats(user.uid),
        getUserProfile(user.uid),
        getUserActivities(user.uid, 20),
      ]);
      setStats(userStats);
      setProfile(userProfile);
      setRunHistory(history);
    } catch (error) {
      console.error("Erro ao carregar perfil:", error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const setPrivacy = async (value: boolean) => {
    if (!user) return;
    try {
      await createUserProfile(user.uid, { privateProfile: value });
      setProfile((prev) => prev ? { ...prev, privateProfile: value } : prev);
      toast.success(value ? "Perfil privado ativado." : "Perfil público ativado.");
    } catch (error) {
      console.error("Erro ao atualizar privacidade:", error);
      toast.error("Não foi possível atualizar a privacidade.");
    }
  };

  return { loading, profile, stats, runHistory, refresh, setPrivacy };
}
