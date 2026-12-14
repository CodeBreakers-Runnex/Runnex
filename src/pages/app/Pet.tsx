import { useState } from "react";
import HelpButton from "@/components/help/HelpButton";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Loader2, ShoppingBag } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { usePet } from "@/hooks/usePet";
import type { PetAccessorySlot } from "@/types";
import { getLevelFromXP, LEVELS } from "@/lib/gamification";
import { ACHIEVEMENTS } from "@/lib/achievements";
import { ACCESSORY_SLOTS, PET_ACCESSORIES, getAccessoryById, getPetMood, getPetSpeciesInfo } from "@/lib/pet";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";
import ScreenTitle from "@/components/ScreenTitle";
import CoinShopSheet from "@/components/CoinShopSheet";
import PetOnboarding from "@/components/pet/PetOnboarding";
import PetHero from "@/components/pet/PetHero";
import AccessoryRow from "@/components/pet/AccessoryRow";

type PetTab = "acessorios" | "loja";

export default function Pet() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [coinShopOpen, setCoinShopOpen] = useState(false);
  const pet = usePet(user, () => setCoinShopOpen(true));
  const { profile, stats, equippedBySlot, isAccessoryOwned, busyAccessoryId } = pet;
  const [tab, setTab] = useState<PetTab>("acessorios");
  const [storeSlot, setStoreSlot] = useState<PetAccessorySlot | "todos">("todos");

  if (pet.loading) {
    return (
      <div className="app-shell flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-purple-500" size={40} />
        <p className="text-[10px] font-black text-muted-foreground tracking-[0.2em] uppercase">Carregando pet...</p>
      </div>
    );
  }

  if (pet.loadError) {
    return (
      <div className="app-shell flex flex-col items-center justify-center gap-5 px-6 text-center safe-top">
        <p className="font-display text-xl font-black">Erro ao carregar dados</p>
        <p className="text-sm text-muted-foreground">Não foi possível carregar seu pet agora.</p>
        <button
          onClick={pet.reload}
          className="rounded-xl bg-purple-600 hover:bg-purple-700 transition px-6 py-3 text-xs font-black uppercase tracking-widest text-white"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  if (!profile?.petSpecies) {
    return <PetOnboarding onAdopt={pet.adopt} adopting={pet.adopting} />;
  }

  const levelInfo = getLevelFromXP(profile.totalXP || 0);
  const stageIndex = Math.max(0, LEVELS.findIndex((level) => level.name === levelInfo.currentLevel));
  const equippedAccessories = ACCESSORY_SLOTS
    .map((slot) => getAccessoryById(equippedBySlot[slot.id]))
    .filter((accessory): accessory is NonNullable<typeof accessory> => Boolean(accessory));

  const unlockedAccessories = PET_ACCESSORIES.filter((accessory) => accessory.source === "achievement" && isAccessoryOwned(accessory));
  const lockedAchievementAccessories = PET_ACCESSORIES.filter((accessory) => accessory.source === "achievement" && !isAccessoryOwned(accessory));
  const ownedStoreAccessories = PET_ACCESSORIES.filter((accessory) => accessory.source === "store" && isAccessoryOwned(accessory));
  const storeAccessories = PET_ACCESSORIES.filter(
    (accessory) =>
      accessory.source === "store" &&
      !isAccessoryOwned(accessory) &&
      (storeSlot === "todos" || accessory.slot === storeSlot),
  ).sort((a, b) => (a.price || 0) - (b.price || 0));

  return (
    <div className="app-shell pb-24 safe-top">
      <header className="bg-card border-b border-border sticky top-0 z-40 px-5 py-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-card border border-border text-muted-foreground"
            aria-label="Voltar"
          >
            <ArrowLeft size={18} />
          </button>
          <ScreenTitle title={profile.petName || "Pet"} className="flex-1" />
          {pet.purchasesEnabled ? (
            <button
              onClick={() => setCoinShopOpen(true)}
              className="flex items-center gap-1.5 rounded-full border border-purple-500/25 bg-purple-500/10 px-3 py-2 text-xs font-black text-purple-300 active:scale-95 transition"
              aria-label="Comprar RunCoins"
            >
              🪙 {(profile.petCoins || 0).toLocaleString("pt-BR")}
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-purple-600 text-[11px] leading-none text-white">+</span>
            </button>
          ) : (
            <div
              className="flex items-center gap-1.5 rounded-full border border-purple-500/25 bg-purple-500/10 px-3 py-2 text-xs font-black text-purple-300"
              aria-label="Saldo de RunCoins"
            >
              🪙 {(profile.petCoins || 0).toLocaleString("pt-BR")}
            </div>
          )}
          <HelpButton topic="runcoins" />
        </div>
      </header>

      <PetHero
        species={profile.petSpecies}
        speciesInfo={getPetSpeciesInfo(profile.petSpecies)}
        name={profile.petName}
        mood={getPetMood(stats.currentStreak)}
        glowSize={12 + stageIndex * 8}
        equippedAccessories={equippedAccessories}
        levelName={levelInfo.currentLevel}
        levelProgress={levelInfo.progress}
      />

      <section className="px-6 mt-8">
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setTab("acessorios")}
            className={`rounded-2xl py-3 text-xs font-black uppercase tracking-widest transition ${
              tab === "acessorios" ? "bg-purple-600 text-white" : "bg-card border border-border text-muted-foreground"
            }`}
          >
            Acessórios
          </button>
          <button
            onClick={() => setTab("loja")}
            className={`flex items-center justify-center gap-1.5 rounded-2xl py-3 text-xs font-black uppercase tracking-widest transition ${
              tab === "loja" ? "bg-purple-600 text-white" : "bg-card border border-border text-muted-foreground"
            }`}
          >
            <ShoppingBag size={13} />
            Loja
          </button>
        </div>
      </section>

      <AnimatePresence mode="wait">
        {tab === "acessorios" ? (
          <motion.section
            key="acessorios"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="px-6 mt-5 space-y-3"
          >
            {[...unlockedAccessories, ...ownedStoreAccessories].map((accessory) => (
              <AccessoryRow
                key={accessory.id}
                accessory={accessory}
                equipped={equippedBySlot[accessory.slot] === accessory.id}
                locked={false}
                busy={busyAccessoryId === accessory.id}
                onAction={() => pet.toggleEquip(accessory)}
                actionLabel={equippedBySlot[accessory.slot] === accessory.id ? "Desequipar" : "Equipar"}
              />
            ))}

            {lockedAchievementAccessories.map((accessory) => {
              const achievement = ACHIEVEMENTS.find((item) => item.id === accessory.achievementId);
              return (
                <AccessoryRow
                  key={accessory.id}
                  accessory={accessory}
                  equipped={false}
                  locked
                  busy={false}
                  lockedHint={achievement ? `Conquiste "${achievement.name}"` : "Bloqueado"}
                />
              );
            })}
          </motion.section>
        ) : (
          <motion.section
            key="loja"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="px-6 mt-5 space-y-3"
          >
            <div className="flex gap-2 overflow-x-auto pb-1">
              {[{ id: "todos" as const, label: "Todos" }, ...ACCESSORY_SLOTS].map((slot) => (
                <button
                  key={slot.id}
                  onClick={() => setStoreSlot(slot.id)}
                  className={`shrink-0 rounded-full px-4 py-2 text-[10px] font-black uppercase tracking-widest transition ${
                    storeSlot === slot.id ? "bg-purple-600 text-white" : "bg-card border border-border text-muted-foreground"
                  }`}
                >
                  {slot.label}
                </button>
              ))}
            </div>
            {storeAccessories.length === 0 ? (
              <div className={cn(GLASS_CARD_CLASS, "p-8 text-center")}>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-muted-foreground">Você já tem todos os itens desta categoria!</p>
              </div>
            ) : (
              storeAccessories.map((accessory) => (
                <AccessoryRow
                  key={accessory.id}
                  accessory={accessory}
                  equipped={false}
                  locked={false}
                  busy={busyAccessoryId === accessory.id}
                  onAction={() => pet.buy(accessory)}
                  actionLabel={`Comprar · 🪙 ${accessory.price}`}
                  disabled={(profile.petCoins || 0) < (accessory.price || 0)}
                />
              ))
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {user && pet.purchasesEnabled && (
        <CoinShopSheet
          open={coinShopOpen}
          userId={user.uid}
          balance={profile.petCoins || 0}
          onClose={() => setCoinShopOpen(false)}
          onPurchased={pet.setCoins}
        />
      )}
    </div>
  );
}
