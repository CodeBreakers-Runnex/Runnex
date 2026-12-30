// Botão "?" reutilizável: abre uma explicação curta do tema e um atalho
// "Perguntar ao treinador", que leva ao chat com a dúvida já escrita.
import { useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CircleHelp, MessageCircle, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useBackHandler } from "@/hooks/useBackHandler";
import { HELP_TOPICS, type HelpTopicId } from "@/lib/helpTopics";
import { cn } from "@/lib/utils";

export const COACH_DRAFT_STATE = "coachDraft";

export default function HelpButton({ topic, className }: { topic: HelpTopicId; className?: string }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const titleId = useId();
  const help = HELP_TOPICS[topic];
  useBackHandler(open, () => setOpen(false));

  const askCoach = () => {
    setOpen(false);
    navigate("/treinador", { state: { [COACH_DRAFT_STATE]: help.question } });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Ajuda: ${help.title}`}
        aria-haspopup="dialog"
        className={cn("inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:text-foreground", className)}
      >
        <CircleHelp size={16} aria-hidden />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            key="help"
            className="fixed inset-0 z-[1250] flex items-end justify-center bg-background/70 p-4 backdrop-blur-sm sm:items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              onClick={(event) => event.stopPropagation()}
              initial={reduceMotion ? false : { y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { y: 24, opacity: 0 }}
              className="w-full max-w-md rounded-3xl border border-border bg-card p-5 shadow-xl"
            >
              <div className="mb-2 flex items-start justify-between gap-3">
                <h2 id={titleId} className="text-lg font-black">{help.title}</h2>
                <button type="button" onClick={() => setOpen(false)} aria-label="Fechar ajuda" autoFocus className="rounded-full p-1 text-muted-foreground">
                  <X size={18} aria-hidden />
                </button>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">{help.text}</p>
              <button
                type="button"
                onClick={askCoach}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 py-3 text-sm font-black text-white transition hover:bg-purple-700"
              >
                <MessageCircle size={16} aria-hidden /> Perguntar ao treinador
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
