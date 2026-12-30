import { motion } from "framer-motion";
import { Loader2, Music, Pause, Play, Square } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  isRunning: boolean;
  isPaused: boolean;
  isSaving: boolean;
  startDisabled: boolean;
  showMusic: boolean;
  onStart: () => void;
  onFinish: () => void;
  onTogglePause: () => void;
  onOpenMusic: () => void;
};

const Spacer = () => <div className="w-14 h-14" aria-hidden="true" />;
const SIDE_BUTTON = "w-14 h-14 rounded-2xl bg-card border border-border flex items-center justify-center active:scale-95 transition-transform";

const RunControls = ({ isRunning, isPaused, isSaving, startDisabled, showMusic, onStart, onFinish, onTogglePause, onOpenMusic }: Props) => (
  <footer className="px-4 pt-3 pb-4 safe-bottom">
    <div className="flex items-center justify-center gap-8">
      {!isRunning ? (
        <>
          {showMusic ? (
            <motion.button
              initial={{ opacity: 0, scale: 0.82, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              whileTap={{ scale: 0.9 }}
              onClick={onOpenMusic}
              className={`${SIDE_BUTTON} text-purple-500`}
              aria-label="Abrir musica"
            >
              <Music size={24} />
            </motion.button>
          ) : <Spacer />}
          <motion.button
            initial={{ opacity: 0, scale: 0.82, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.9 }}
            onClick={onStart}
            disabled={startDisabled}
            className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center shadow-[0_14px_44px_rgba(147,51,234,0.48)] border-4 border-background group animate-soft-glow"
            aria-label="Iniciar corrida"
          >
            <Play size={34} className="text-white fill-current ml-2 group-hover:scale-110 transition-transform" />
          </motion.button>
          <Spacer />
        </>
      ) : (
        <div className="flex w-full max-w-md items-stretch gap-3">
          <button
            type="button"
            onClick={onTogglePause}
            disabled={isSaving}
            className="flex h-16 flex-1 items-center justify-center gap-2 rounded-full bg-purple-600 text-lg font-bold text-white transition-transform active:scale-[0.98] disabled:opacity-50"
            aria-label={isPaused ? "Retomar corrida" : "Pausar corrida"}
          >
            {isPaused ? <Play size={22} className="fill-current" /> : <Pause size={22} className="fill-current" />}
            {isPaused ? "Retomar" : "Pausar"}
          </button>
          <button
            type="button"
            onClick={onFinish}
            disabled={isSaving}
            className={cn(
              "flex h-16 items-center justify-center gap-2 rounded-full text-lg font-bold transition-transform active:scale-[0.98] disabled:opacity-50",
              isPaused ? "flex-1 bg-zinc-100 text-black" : "w-16 border border-border bg-card text-foreground",
            )}
            aria-label="Finalizar corrida"
          >
            {isSaving ? <Loader2 className="animate-spin" /> : <Square size={20} className="fill-current" />}
            {isPaused && !isSaving && "Concluir"}
          </button>
          {showMusic && (
            <button type="button" onClick={onOpenMusic} className={`${SIDE_BUTTON} text-purple-500`} aria-label="Abrir musica">
              <Music size={24} />
            </button>
          )}
        </div>
      )}
    </div>
  </footer>
);

export default RunControls;
