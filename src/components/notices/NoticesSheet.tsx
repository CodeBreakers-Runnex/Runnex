// Lista do sino: curtidas novas e os avisos calculados (tênis, meta,
// treino e tempo sem correr). Cada aviso leva à tela onde se resolve.
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bell, CalendarClock, Footprints, Heart, Settings2, Target, Timer, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useBackHandler } from "@/hooks/useBackHandler";
import type { Notice } from "@/lib/notices";
import type { NoticeType } from "@/lib/settings";

const ICONS: Record<NoticeType, typeof Bell> = { tenis: Footprints, meta: Target, treino: CalendarClock, pausa: Timer };

export default function NoticesSheet({ open, onClose, notices, newLikes }: { open: boolean; onClose: () => void; notices: Notice[]; newLikes: boolean }) {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  useBackHandler(open, onClose);
  const go = (to: string) => { onClose(); navigate(to); };
  const empty = notices.length === 0 && !newLikes;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="notices"
          className="fixed inset-0 z-[1250] flex items-start justify-center bg-background/70 p-4 pt-20 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          onKeyDown={(event) => event.key === "Escape" && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="notices-title"
            onClick={(event) => event.stopPropagation()}
            initial={reduceMotion ? false : { y: -16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { y: -16, opacity: 0 }}
            className="w-full max-w-md rounded-3xl border border-border bg-card p-5 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 id="notices-title" className="text-lg font-black">Avisos</h2>
              <button type="button" onClick={onClose} aria-label="Fechar avisos" autoFocus className="rounded-full p-1 text-muted-foreground">
                <X size={18} aria-hidden />
              </button>
            </div>

            {empty ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Nenhum aviso por agora. Bons treinos!</p>
            ) : (
              <ul className="space-y-2">
                {newLikes && (
                  <li className="flex gap-3 rounded-2xl border border-border bg-background/50 p-3">
                    <Heart size={18} className="mt-0.5 shrink-0 text-purple-400" aria-hidden />
                    <div>
                      <p className="text-sm font-bold">Curtidas novas</p>
                      <p className="text-xs text-muted-foreground">Suas corridas receberam curtidas.</p>
                    </div>
                  </li>
                )}
                {notices.map((notice) => {
                  const Icon = ICONS[notice.type];
                  return (
                    <li key={notice.id}>
                      <button type="button" onClick={() => go(notice.to)} className="flex w-full gap-3 rounded-2xl border border-border bg-background/50 p-3 text-left transition hover:border-purple-500/40">
                        <Icon size={18} className="mt-0.5 shrink-0 text-purple-400" aria-hidden />
                        <div>
                          <p className="text-sm font-bold">{notice.title}</p>
                          <p className="text-xs text-muted-foreground">{notice.text}</p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <button type="button" onClick={() => go("/profile?configuracoes=avisos")} className="mt-4 flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-foreground">
              <Settings2 size={14} aria-hidden /> Escolher quais avisos receber
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
