import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { PetSpecies } from "@/types";
import { PET_SPECIES, getPetSpeciesInfo } from "@/lib/pet";

export default function PetOnboarding({ onAdopt, adopting }: { onAdopt: (species: PetSpecies, name: string) => void; adopting: boolean }) {
  const [species, setSpecies] = useState<PetSpecies | null>(null);
  const [name, setName] = useState("");
  const selectedInfo = getPetSpeciesInfo(species);

  const handleSubmit = () => {
    if (!species) {
      toast.error("Escolha um pet para adotar.");
      return;
    }
    if (!name.trim()) {
      toast.error("Dê um nome ao seu pet.");
      return;
    }
    onAdopt(species, name.trim());
  };

  return (
    <div className="app-shell flex flex-col items-center px-6 pt-16 pb-10 safe-top text-center">
      <Sparkles size={36} className="text-purple-500" />
      <h1 className="mt-4 font-display text-3xl font-black uppercase tracking-tighter">Adote seu pet</h1>
      <p className="mt-2 max-w-xs text-sm text-muted-foreground">
        Escolha um companheiro de velocidade. Ele evolui com seu XP e fica mais feliz quanto mais você corre.
      </p>

      <div className="mt-8 grid w-full max-w-sm grid-cols-3 gap-3">
        {PET_SPECIES.map((item) => (
          <button
            key={item.id}
            onClick={() => setSpecies(item.id)}
            className={`flex flex-col items-center gap-2 rounded-2xl border p-4 transition ${
              species === item.id ? "border-purple-500 bg-purple-500/10" : "border-border bg-card"
            }`}
          >
            <img src={item.image} alt={item.label} className="h-16 w-16 object-contain" />
            <span className="text-[10px] font-black uppercase tracking-widest text-foreground/80">{item.label}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {selectedInfo ? (
          <motion.div
            key={selectedInfo.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-4 w-full max-w-sm rounded-2xl border border-purple-500/30 bg-purple-500/5 p-4 text-left"
          >
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-purple-400">{selectedInfo.tagline}</p>
            <p className="mt-1 text-sm leading-relaxed text-foreground/85">{selectedInfo.description}</p>
          </motion.div>
        ) : (
          <p className="mt-4 max-w-sm text-xs text-muted-foreground">Toque num pet pra ver com que tipo de corredor ele combina.</p>
        )}
      </AnimatePresence>

      <div className="mt-8 w-full max-w-sm text-left">
        <label className="mb-2 block text-[10px] font-black uppercase tracking-[0.18em] text-muted-foreground">Nome do pet</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={30}
          placeholder="Ex: Flash"
          className="w-full bg-secondary border border-input rounded-xl px-4 py-4 text-sm outline-none focus:border-purple-500 transition"
        />
      </div>

      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={handleSubmit}
        disabled={adopting}
        className="mt-8 flex w-full max-w-sm items-center justify-center gap-2 rounded-2xl bg-purple-600 hover:bg-purple-700 transition py-4 text-sm font-black uppercase tracking-widest text-white disabled:opacity-60"
      >
        {adopting ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
        Adotar
      </motion.button>
    </div>
  );
}
