import { useCallback, useEffect, useMemo, useState } from "react";
import type { User } from "firebase/auth";
import { toast } from "sonner";
import { choosePet, equipPetAccessory, getUserProfile, getUserStats, purchasePetAccessory } from "@/services/database";
import type { PetAccessorySlot, PetSpecies, UserProfile, UserStats } from "@/types";
import { getUnlockedAchievementIds } from "@/lib/achievements";
import { getCoinPacks } from "@/services/coinsApi";
import type { PetAccessory } from "@/lib/pet";

const EMPTY_STATS: UserStats = {
  totalKm: "0.0",
  runsCount: 0,
  totalTime: "0m",
  totalCalories: 0,
  averagePace: "0'00\"",
  currentStreak: 0,
  weeklyTotalKm: 0,
  bestActivity: null,
  lastActivity: null,
  weeklyData: [],
  hasHourLongRun: false,
  hasSub10kRun: false,
  dawnRunsCount: 0,
  nightRunsCount: 0,
};

// Perfil e estatísticas do dono do pet, com adotar, equipar e comprar
// acessórios. Equipar e comprar atualizam o perfil local sem recarregar.
// `onNeedCoins` abre a loja de RunCoins quando falta saldo e ela está ligada.
export function usePet(user: User | null, onNeedCoins: () => void) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<UserStats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [adopting, setAdopting] = useState(false);
  const [busyAccessoryId, setBusyAccessoryId] = useState<string | null>(null);
  // Compra de RunCoins só existe quando o servidor a habilita (hoje só em
  // ambiente de teste). Desligada, a loja não aparece: antes mostrava pacotes
  // com preço, todos desabilitados. Sem resposta do servidor, vale desligada.
  const [purchasesEnabled, setPurchasesEnabled] = useState(false);

  useEffect(() => {
    getCoinPacks()
      .then((info) => setPurchasesEnabled(info.mockPurchases))
      .catch(() => setPurchasesEnabled(false));
  }, []);

  const loadPetData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(false);
    try {
      const [profileData, statsData] = await Promise.all([
        getUserProfile(user.uid),
        getUserStats(user.uid),
      ]);
      setProfile(profileData);
      setStats(statsData);
    } catch (error) {
      console.error("Erro ao carregar o pet:", error);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadPetData();
  }, [loadPetData]);

  const adopt = async (species: PetSpecies, name: string) => {
    if (!user) return;
    setAdopting(true);
    try {
      await choosePet(user.uid, species, name);
      toast.success(`${name} agora faz parte da sua jornada!`);
      await loadPetData();
    } catch (error) {
      console.error("Erro ao adotar pet:", error);
      toast.error("Não foi possível adotar o pet agora.");
    } finally {
      setAdopting(false);
    }
  };

  const unlockedAchievementIds = useMemo(() => getUnlockedAchievementIds(stats, profile), [stats, profile]);
  const purchasedAccessoryIds = useMemo(() => profile?.petUnlockedAccessoryIds || [], [profile]);

  const equippedBySlot: Record<PetAccessorySlot, string | null> = {
    cabeca: profile?.petEquippedCabeca || null,
    pescoco: profile?.petEquippedPescoco || null,
    fundo: profile?.petEquippedFundo || null,
    corpo: profile?.petEquippedCorpo || null,
    pes: profile?.petEquippedPes || null,
  };

  /** Acessório de conquista: conquista desbloqueada. Da loja: comprado. */
  const isAccessoryOwned = useCallback((accessory: PetAccessory) => {
    if (accessory.source === "achievement") {
      return Boolean(accessory.achievementId && unlockedAchievementIds.includes(accessory.achievementId));
    }
    return purchasedAccessoryIds.includes(accessory.id);
  }, [unlockedAchievementIds, purchasedAccessoryIds]);

  const toggleEquip = async (accessory: PetAccessory) => {
    if (!user) return;
    const currentlyEquipped = equippedBySlot[accessory.slot] === accessory.id;
    setBusyAccessoryId(accessory.id);
    try {
      await equipPetAccessory(user.uid, accessory.slot, currentlyEquipped ? null : accessory.id);
      setProfile((prev) => prev ? {
        ...prev,
        petEquippedCabeca: accessory.slot === "cabeca" ? (currentlyEquipped ? null : accessory.id) : prev.petEquippedCabeca,
        petEquippedPescoco: accessory.slot === "pescoco" ? (currentlyEquipped ? null : accessory.id) : prev.petEquippedPescoco,
        petEquippedFundo: accessory.slot === "fundo" ? (currentlyEquipped ? null : accessory.id) : prev.petEquippedFundo,
        petEquippedCorpo: accessory.slot === "corpo" ? (currentlyEquipped ? null : accessory.id) : prev.petEquippedCorpo,
        petEquippedPes: accessory.slot === "pes" ? (currentlyEquipped ? null : accessory.id) : prev.petEquippedPes,
      } : prev);
    } catch (error) {
      console.error("Erro ao equipar acessorio:", error);
      toast.error("Não foi possível equipar agora.");
    } finally {
      setBusyAccessoryId(null);
    }
  };

  const buy = async (accessory: PetAccessory) => {
    if (!user || !accessory.price) return;
    if ((profile?.petCoins || 0) < accessory.price) {
      toast.error(
        "RunCoins insuficientes.",
        purchasesEnabled
          ? { action: { label: "Comprar", onClick: onNeedCoins } }
          : { description: "Corra para ganhar mais: 1 km = 1 RunCoin." },
      );
      return;
    }
    setBusyAccessoryId(accessory.id);
    try {
      await purchasePetAccessory(user.uid, accessory.id);
      toast.success(`${accessory.label} comprado!`);
      setProfile((prev) => prev ? {
        ...prev,
        petCoins: (prev.petCoins || 0) - accessory.price!,
        petUnlockedAccessoryIds: [...(prev.petUnlockedAccessoryIds || []), accessory.id],
      } : prev);
    } catch (error) {
      console.error("Erro ao comprar acessorio:", error);
      toast.error("Não foi possível comprar agora.");
    } finally {
      setBusyAccessoryId(null);
    }
  };

  return {
    profile,
    stats,
    loading,
    loadError,
    adopting,
    busyAccessoryId,
    purchasesEnabled,
    /** Saldo novo depois de comprar RunCoins. */
    setCoins: (balance: number) => setProfile((prev) => (prev ? { ...prev, petCoins: balance } : prev)),
    equippedBySlot,
    isAccessoryOwned,
    reload: loadPetData,
    adopt,
    toggleEquip,
    buy,
  };
}
