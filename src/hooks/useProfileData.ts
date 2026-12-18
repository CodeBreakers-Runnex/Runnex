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
  const [loadError, setLoadError] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoadError(false);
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
      // Sem isso a tela mostrava XP 0 e histórico vazio, como se fosse uma conta nova.
      console.error("Erro ao carregar perfil:", error);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  /** "Tentar de novo" da tela de erro: mostra o carregando enquanto busca. */
  const retry = () => {
    setLoading(true);
    void refresh();
  };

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

  const setVip = (isVip: boolean) => setProfile((prev) => (prev ? { ...prev, isVip } : prev));

  return { loading, loadError, profile, stats, runHistory, refresh, retry, setPrivacy, setVip };
}
