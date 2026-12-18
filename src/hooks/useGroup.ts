import { useCallback, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { toast } from "sonner";
import { getGroupById, getUserProfile, joinGroup, leaveGroup } from "@/services/database";
import { describeJoinError } from "@/lib/group-join";
import type { RunningGroup, UserProfile } from "@/types";

// Grupo aberto pela rota: carga, se o usuário é membro, entrar (com código
// em grupo privado) e sair.
export function useGroup(groupId: string | undefined, user: User | null) {
  const [group, setGroup] = useState<RunningGroup | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [joining, setJoining] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);

  const loadGroup = useCallback(async () => {
    if (!groupId || !user) return;
    setLoading(true);
    setLoadError(false);
    try {
      const [groupData, profileData] = await Promise.all([
        getGroupById(groupId),
        // Perfil só conta para grupos de demonstração; nos reais quem decide
        // é group.memberIds. Sem ele, o membro continua vendo o grupo.
        getUserProfile(user.uid).catch(() => null),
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
  const isDemoGroup = group?.createdBy === "system";

  const join = async (code?: string) => {
    if (!user || !groupId) return;
    if (group?.isPrivate && !code) {
      setCodeError(null);
      setCodeOpen(true);
      return;
    }
    setJoining(true);
    try {
      await joinGroup(groupId, user.uid, code);
      setCodeOpen(false);
      toast.success("Você entrou no grupo.");
      await loadGroup();
    } catch (error) {
      console.error("Erro ao entrar no grupo:", error);
      if (group?.isPrivate) setCodeError(describeJoinError(error));
      else toast.error(describeJoinError(error));
    } finally {
      setJoining(false);
    }
  };

  /** `onLeft` roda depois de sair com sucesso (ex.: voltar para Social). */
  const leave = async (onLeft: () => void) => {
    if (!user || !groupId) return;
    setLeaving(true);
    try {
      await leaveGroup(groupId, user.uid);
      toast.success("Você saiu do grupo.");
      onLeft();
    } catch (error) {
      console.error("Erro ao sair do grupo:", error);
      toast.error("Não foi possível sair do grupo.");
    } finally {
      setLeaving(false);
    }
  };

  return {
    group,
    loading,
    loadError,
    joining,
    leaving,
    isMember,
    isDemoGroup,
    codeOpen,
    codeError,
    closeCode: () => setCodeOpen(false),
    loadGroup,
    join,
    leave,
  };
}
