import { motion } from "framer-motion";
import { Loader2, Music, Pause, Play, Square } from "lucide-react";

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
        <>
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 360, damping: 22 }}
            whileTap={{ scale: 0.9 }}
            onClick={onFinish}
            disabled={isSaving}
            className={`${SIDE_BUTTON} text-red-500 disabled:opacity-50`}
            aria-label="Finalizar corrida"
          >
            {isSaving ? <Loader2 className="animate-spin" /> : <Square size={24} className="fill-current" />}
          </motion.button>

          <motion.button
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 360, damping: 22, delay: 0.06 }}
            whileTap={{ scale: 0.9 }}
            onClick={onTogglePause}
            disabled={isSaving}
            className="w-20 h-20 rounded-full bg-zinc-100 flex items-center justify-center shadow-[0_16px_42px_rgba(255,255,255,0.16)] border-4 border-background group active:scale-95 transition-transform"
            aria-label={isPaused ? "Retomar corrida" : "Pausar corrida"}
          >
            {isPaused ? <Play size={34} className="text-black fill-current ml-2" /> : <Pause size={34} className="text-black fill-current" />}
          </motion.button>

          {showMusic ? (
            <motion.button
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 360, damping: 22, delay: 0.12 }}
              whileTap={{ scale: 0.9 }}
              onClick={onOpenMusic}
              className={`${SIDE_BUTTON} text-purple-500`}
              aria-label="Abrir musica"
            >
              <Music size={24} />
            </motion.button>
          ) : <Spacer />}
        </>
      )}
    </div>
  </footer>
);

export default RunControls;
