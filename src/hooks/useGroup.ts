import { useCallback, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { toast } from "sonner";
import { getGroupById, getUserProfile, joinGroup, leaveGroup } from "@/services/database";
import type { RunningGroup, UserProfile } from "@/types";

// Carrega o grupo e o perfil do usuário e cuida de entrar/sair do grupo.
export function useGroup(groupId: string | undefined, user: User | null) {
  const [group, setGroup] = useState<RunningGroup | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [joining, setJoining] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const loadGroup = useCallback(async () => {
    if (!groupId || !user) return;
    setLoading(true);
    setLoadError(false);
    try {
      const [groupData, profileData] = await Promise.all([
        getGroupById(groupId),
        getUserProfile(user.uid),
      ]);
      setGroup(groupData);
      setProfile(profileData);
    } catch (error) {
      console.error("Erro ao carregar grupo:", error);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [groupId, user]);

  useEffect(() => {
    loadGroup();
  }, [loadGroup]);

  const isMember = Boolean(
    user &&
    groupId &&
    (
      (profile?.joinedGroupIds || []).includes(groupId) ||
      group?.memberIds.includes(user.uid)
    )
  );

  const join = async () => {
    if (!user || !groupId) return;
    setJoining(true);
    try {
      await joinGroup(groupId, user.uid);
      toast.success("Você entrou no grupo.");
      await loadGroup();
    } catch (error) {
      console.error("Erro ao entrar no grupo:", error);
      toast.error("Não foi possível entrar no grupo.");
    } finally {
      setJoining(false);
    }
  };

  /** Resolve true quando o usuário saiu do grupo. */
  const leave = async () => {
    if (!user || !groupId) return false;
    setLeaving(true);
    try {
      await leaveGroup(groupId, user.uid);
      toast.success("Você saiu do grupo.");
      return true;
    } catch (error) {
      console.error("Erro ao sair do grupo:", error);
      toast.error("Não foi possível sair do grupo.");
      return false;
    } finally {
      setLeaving(false);
    }
  };

  return { group, loading, loadError, joining, leaving, isMember, loadGroup, join, leave };
}
