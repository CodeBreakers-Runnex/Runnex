import { useCallback, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { toast } from "sonner";
import {
  createGroup,
  getGroupActivities,
  getGroupLeaderboard,
  getGroups,
  getUserProfile,
  joinGroup,
  leaveGroup,
  updateGroupPhoto,
} from "@/services/database";
import { resizeImageToDataUrl } from "@/lib/image-resize";
import { describeJoinError } from "@/lib/group-join";
import type { FeedActivity, RunningGroup, UserProfile } from "@/types";
import type { GroupForm } from "@/components/social/GroupCreateModal";

// Lista de grupos da aba Social: carga (só quando `active`), grupo
// selecionado com ranking e feed, e entrar/sair/criar grupo (público ou
// privado, com código).
export function useSocialGroups(active: boolean, user: User | null, onJoined: (groupId: string) => void) {
  const [groups, setGroups] = useState<RunningGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [joinedGroups, setJoinedGroups] = useState<string[]>([]);
  const [isVip, setIsVip] = useState(false);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [groupFeed, setGroupFeed] = useState<FeedActivity[]>([]);
  const [groupLeaderboard, setGroupLeaderboard] = useState<UserProfile[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [joiningGroupId, setJoiningGroupId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  // Grupo privado: grupo pedindo código, erro do código e código recém-criado.
  const [codeGroup, setCodeGroup] = useState<RunningGroup | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [createdCode, setCreatedCode] = useState<{ code: string; groupName: string } | null>(null);

  const selectedGroup = groups.find((group) => group.id === selectedGroupId) || null;

  const loadGroups = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [profile, groupList] = await Promise.all([
        // Perfil só diz em quais grupos a pessoa está: sem ele, a lista aparece.
        getUserProfile(user.uid).catch(() => null),
        getGroups(),
      ]);
      const joined = profile?.joinedGroupIds || [];
      setJoinedGroups(joined);
      setIsVip(Boolean(profile?.isVip));
      setGroups(groupList);
      // joinedGroupIds pode guardar grupo que não existe mais; sem esse filtro
      // nada ficava selecionado e a aba mostrava só o carrossel.
      const exists = (id: string | null) => Boolean(id && groupList.some((group) => group.id === id));
      setSelectedGroupId((current) =>
        exists(current) ? current : joined.find(exists) || groupList[0]?.id || null,
      );
    } catch (error) {
      // Antes a falha virava a lista de grupos de demonstração, sem aviso.
      console.error("Erro ao carregar grupos:", error);
      toast.error("Não foi possível carregar os grupos. Tente de novo.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (active) loadGroups();
  }, [active, loadGroups]);

  useEffect(() => {
    if (!active || !selectedGroup) return;
    let cancelled = false;

    const loadDetails = async () => {
      setDetailsLoading(true);
      try {
        const [feed, leaderboard] = await Promise.all([
          getGroupActivities(selectedGroup),
          getGroupLeaderboard(selectedGroup),
        ]);
        if (!cancelled) {
          setGroupFeed(feed);
          setGroupLeaderboard(leaderboard);
        }
      } finally {
        if (!cancelled) setDetailsLoading(false);
      }
    };

    loadDetails();
    return () => {
      cancelled = true;
    };
  }, [active, selectedGroup]);

  // Grupo privado: o botão abre o pedido de código; o código vai junto no join.
  const join = async (group: RunningGroup, code?: string) => {
    if (!user) return;
    if (group.isPrivate && !code) {
      setCodeError(null);
      setCodeGroup(group);
      return;
    }
    setJoiningGroupId(group.id);
    try {
      await joinGroup(group.id, user.uid, code);
      setCodeGroup(null);
      setJoinedGroups((prev) => [...prev, group.id]);
      toast.success("Voce entrou no grupo.");
      onJoined(group.id);
    } catch (error) {
      console.error("Erro ao entrar no grupo:", error);
      if (group.isPrivate) setCodeError(describeJoinError(error));
      else toast.error(describeJoinError(error));
    } finally {
      setJoiningGroupId(null);
    }
  };

  const leave = async (group: RunningGroup) => {
    if (!user) return;
    try {
      await leaveGroup(group.id, user.uid);
      setJoinedGroups((prev) => prev.filter((id) => id !== group.id));
      toast.success("Voce saiu do grupo.");
      await loadGroups();
    } catch (error) {
      console.error("Erro ao sair do grupo:", error);
      toast.error("Nao foi possivel sair do grupo.");
    }
  };

  /** `onCreated` roda logo após criar (fecha o modal), antes de recarregar a lista. */
  const create = async (form: GroupForm, avatarFile: File | null, userName: string, onCreated: () => void) => {
    if (!user) return;

    const name = form.name.trim();
    const city = form.city.trim();
    const description = form.description.trim();
    const tag = form.tag.trim();

    if (name.length < 3) {
      toast.error("O nome do grupo precisa ter pelo menos 3 letras.");
      return;
    }
    if (!city) {
      toast.error("Informe a cidade do grupo.");
      return;
    }
    if (!description) {
      toast.error("Escreva uma descricao para o grupo.");
      return;
    }
    if (!tag) {
      toast.error("Informe uma tag para o grupo.");
      return;
    }

    setCreating(true);
    try {
      const { id: groupId, joinCode } = await createGroup({
        name,
        city,
        description,
        tag,
        isPrivate: form.isPrivate && isVip,
        userId: user.uid,
        userName,
      });

      if (avatarFile) {
        try {
          const dataUrl = await resizeImageToDataUrl(avatarFile);
          await updateGroupPhoto(groupId, dataUrl);
        } catch (avatarError) {
          console.warn("Nao foi possivel enviar a foto do grupo:", avatarError);
          toast.warning("Grupo criado, mas a foto nao pode ser enviada agora.");
        }
      }

      onCreated();
      if (joinCode) setCreatedCode({ code: joinCode, groupName: name });
      setSelectedGroupId(groupId);
      toast.success("Comunidade criada.");
      await loadGroups();
    } catch (error) {
      console.error("Erro ao criar grupo:", error);
      toast.error("Nao foi possivel criar a comunidade.");
      return;
    } finally {
      setCreating(false);
    }
  };

  return {
    groups,
    loading,
    joinedGroups,
    isVip,
    selectedGroupId,
    selectedGroup,
    selectGroup: setSelectedGroupId,
    groupFeed,
    groupLeaderboard,
    detailsLoading,
    joiningGroupId,
    creating,
    codeGroup,
    codeError,
    closeCodeRequest: () => setCodeGroup(null),
    createdCode,
    closeCreatedCode: () => setCreatedCode(null),
    join,
    leave,
    create,
  };
}
