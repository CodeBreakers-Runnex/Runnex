import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Loader2, Lock, Plus, Users, X } from "lucide-react";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";
import { useBackHandler } from "@/hooks/useBackHandler";

export type GroupForm = {
  name: string;
  city: string;
  description: string;
  tag: string;
  isPrivate: boolean;
};

const EMPTY_GROUP_FORM: GroupForm = {
  name: "",
  city: "",
  description: "",
  tag: "",
  isPrivate: false,
};

export default function GroupCreateModal({
  open,
  onClose,
  onCreate,
  creating,
  canCreatePrivate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (form: GroupForm, avatarFile: File | null) => void;
  creating: boolean;
  /** Grupo privado é benefício do plano VIP. */
  canCreatePrivate: boolean;
}) {
  const [form, setForm] = useState<GroupForm>(EMPTY_GROUP_FORM);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  useBackHandler(open, () => { if (!creating) onClose(); });

  useEffect(() => {
    if (open) {
      setForm(EMPTY_GROUP_FORM);
      setAvatarFile(null);
      setAvatarPreview(null);
    }
  }, [open]);

  const handleAvatarSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1100] bg-background/80 backdrop-blur-md"
            onClick={onClose}
          />
          <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className={cn(GLASS_CARD_CLASS, "w-full max-w-lg max-h-[86svh] overflow-y-auto no-scrollbar p-5 pointer-events-auto")}
            >
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="text-[9px] font-black uppercase tracking-[0.25em] text-muted-foreground">Comunidade</p>
                  <h2 className="font-display text-2xl font-black text-purple-500">CRIAR GRUPO</h2>
                </div>
                <button onClick={onClose} className="h-10 w-10 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground" aria-label="Fechar">
                  <X size={18} />
                </button>
              </div>

              <div className="mb-5 flex justify-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="group relative h-24 w-24 overflow-hidden rounded-3xl border border-border bg-secondary/60 flex items-center justify-center"
                  aria-label="Escolher foto do grupo"
                >
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Preview do grupo" className="h-full w-full object-cover" />
                  ) : (
                    <Users size={28} className="text-muted-foreground/70" />
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition group-hover:opacity-100">
                    <Camera size={22} className="text-white" />
                  </div>
                </button>
              </div>

              <div className="space-y-4">
                {[
                  { key: "name", label: "Nome", placeholder: "Ex: Longao de domingo" },
                  { key: "city", label: "Cidade", placeholder: "Ex: Sao Paulo, SP" },
                  { key: "tag", label: "Tag", placeholder: "Ex: 10K" },
                ].map((field) => (
                  <label key={field.key} className="block">
                    <span className="mb-2 block text-[10px] font-black uppercase tracking-[0.18em] text-muted-foreground">{field.label} *</span>
                    <input
                      required
                      value={form[field.key as "name" | "city" | "tag"]}
                      onChange={(event) => setForm((prev) => ({ ...prev, [field.key]: event.target.value }))}
                      placeholder={field.placeholder}
                      className="w-full bg-secondary border border-input rounded-xl px-4 py-4 text-sm outline-none focus:border-purple-500 transition"
                    />
                  </label>
                ))}

                <label className="block">
                  <span className="mb-2 block text-[10px] font-black uppercase tracking-[0.18em] text-muted-foreground">Descricao *</span>
                  <textarea
                    required
                    value={form.description}
                    onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                    placeholder="Conte o objetivo do grupo"
                    rows={3}
                    className="w-full resize-none bg-secondary border border-input rounded-xl px-4 py-4 text-sm outline-none focus:border-purple-500 transition"
                  />
                </label>

                <label className={cn("flex items-start gap-3 rounded-xl border border-input bg-secondary/60 p-4", canCreatePrivate ? "cursor-pointer" : "opacity-60")}>
                  <input
                    type="checkbox"
                    disabled={!canCreatePrivate}
                    checked={form.isPrivate && canCreatePrivate}
                    onChange={(event) => setForm((prev) => ({ ...prev, isPrivate: event.target.checked }))}
                    className="mt-1 h-4 w-4 accent-purple-600"
                  />
                  <span>
                    <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-[0.14em]">
                      <Lock size={12} className="text-purple-500" /> Grupo privado
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {canCreatePrivate
                        ? "Só entra quem tiver o código. Você recebe o código ao criar."
                        : "Benefício do plano VIP. Veja o plano VIP no seu Perfil."}
                    </span>
                  </span>
                </label>
              </div>

              <button
                onClick={() => onCreate(form, avatarFile)}
                disabled={creating}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-700 transition py-4 text-xs font-black uppercase tracking-widest text-white disabled:opacity-60"
              >
                {creating ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                Criar comunidade
              </button>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
