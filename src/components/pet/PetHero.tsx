import { motion } from "framer-motion";
import HelpButton from "@/components/help/HelpButton";
import type { PetAccessorySlot, PetSpecies } from "@/types";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";
import {
  PET_MOOD_LABEL,
  getAccessoryAnchor,
  getAccessoryImage,
  type PetAccessory,
  type PetMood,
  type PetSpeciesInfo,
} from "@/lib/pet";

// Animacao de "vivo" do pet, uma por humor: feliz pula mais e mais rapido,
// cansado balanca devagar, triste quase nao se mexe (cabisbaixo).
const PET_IDLE_ANIMATION: Record<PetMood, { y: number[]; rotate: number[]; duration: number }> = {
  feliz: { y: [0, -14, 0], rotate: [-6, 6, -6], duration: 1.1 },
  cansado: { y: [0, -4, 0], rotate: [-3, 3, -3], duration: 2.2 },
  triste: { y: [0, 3, 0], rotate: [-2, 2, -2], duration: 3.4 },
};

// Ordem de empilhamento no corpo: pés por baixo, chapéu por cima.
const SLOT_LAYER: Record<PetAccessorySlot, number> = { fundo: 0, pes: 1, corpo: 2, pescoco: 3, cabeca: 4 };

type Props = {
  species: PetSpecies;
  speciesInfo: PetSpeciesInfo | null;
  name?: string | null;
  mood: PetMood;
  /** Brilho em volta do pet; cresce com o nível. */
  glowSize: number;
  /** Acessórios equipados, um por slot. */
  equippedAccessories: PetAccessory[];
  levelName: string;
  levelProgress: number;
};

// Pet com arte e acessórios presos no corpo, nome, humor e barra de nível.
export default function PetHero({ species, speciesInfo, name, mood, glowSize, equippedAccessories, levelName, levelProgress }: Props) {
  const backgroundAccessory = equippedAccessories.find((accessory) => accessory.slot === "fundo");
  const wornWithImage = equippedAccessories.filter(
    (accessory) => accessory.slot !== "fundo" && getAccessoryImage(accessory, species),
  );
  const emojiOnly = equippedAccessories.filter((accessory) => !getAccessoryImage(accessory, species));

  return (

    <section className="px-6 pt-8 flex flex-col items-center text-center">
      <motion.div
        animate={{ boxShadow: [
          `0 0 ${glowSize}px rgba(147,51,234,0.25)`,
          `0 0 ${glowSize * 1.4}px rgba(147,51,234,0.45)`,
          `0 0 ${glowSize}px rgba(147,51,234,0.25)`,
        ] }}
        transition={{ duration: PET_IDLE_ANIMATION[mood].duration * 1.5, repeat: Infinity, ease: "easeInOut" }}
        className="relative flex h-48 w-48 items-center justify-center rounded-[2.5rem] border border-purple-500/25 bg-purple-500/10"
      >
        {backgroundAccessory?.image && (
          <img src={backgroundAccessory.image} alt="" className="absolute inset-0 h-full w-full rounded-[2.5rem] object-cover" />
        )}
        <motion.div
          className="relative h-full w-full"
          animate={{ y: PET_IDLE_ANIMATION[mood].y, rotate: PET_IDLE_ANIMATION[mood].rotate }}
          transition={{ duration: PET_IDLE_ANIMATION[mood].duration, repeat: Infinity, ease: "easeInOut" }}
        >
          <img src={speciesInfo?.image} alt={speciesInfo?.label} className="h-full w-full object-contain" />
          {/* Acessórios com arte ficam presos no corpo e se mexem junto com o pet. */}
          {species && wornWithImage.map((accessory) => {
            const anchor = getAccessoryAnchor(accessory, species);
            return (
              <motion.img
                key={accessory.id}
                src={getAccessoryImage(accessory, species)}
                alt={accessory.label}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                className="pointer-events-none absolute"
                style={{
                  left: `${anchor.x * 100}%`,
                  top: `${anchor.y * 100}%`,
                  width: `${anchor.width * 100}%`,
                  translateX: "-50%",
                  translateY: "-50%",
                  rotate: anchor.rotate,
                  scaleY: anchor.scaleY ?? 1,
                  zIndex: SLOT_LAYER[accessory.slot],
                }}
              />
            );
          })}
        </motion.div>
        {/* Acessórios ainda sem arte aparecem como selos no canto. */}
        <div className="absolute -bottom-3 -right-3 flex gap-0.5">
          {emojiOnly.map((accessory, index) => (
            <motion.span
              key={accessory.id}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 18, delay: index * 0.08 }}
              className="text-2xl drop-shadow"
              title={accessory.label}
            >
              {accessory.emoji}
            </motion.span>
          ))}
        </div>
      </motion.div>

      <p className="mt-5 font-display text-2xl font-black uppercase tracking-tighter">{name}</p>
      <p className="mt-1 text-xs font-black uppercase tracking-widest text-muted-foreground">{speciesInfo?.label}</p>
      {speciesInfo && <p className="mt-1 text-[10px] font-black uppercase tracking-[0.18em] text-purple-400">{speciesInfo.tagline}</p>}
      <div className="mt-3 flex items-center gap-1">
        <div className="rounded-full border border-border bg-card px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
          {PET_MOOD_LABEL[mood]}
        </div>
        <HelpButton topic="pet" />
      </div>

      <div className={cn(GLASS_CARD_CLASS, "mt-6 w-full max-w-sm p-5")}>
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Nível</p>
          <span className="text-xs font-black text-purple-400">{levelName}</span>
        </div>
        <div className="mt-2 h-3 rounded-full bg-background/80 border border-border p-0.5">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${levelProgress}%` }}
            className="h-full rounded-full bg-purple-500"
          />
        </div>
      </div>
    </section>
  );
}
