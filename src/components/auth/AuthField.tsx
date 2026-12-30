import type { ComponentType, ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { authItemVariants } from "@/lib/authMotion";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

const EYE_MOTION = {
  initial: { opacity: 0, rotate: -90, scale: 0.8 },
  animate: { opacity: 1, rotate: 0, scale: 1 },
  exit: { opacity: 0, rotate: 90, scale: 0.8 },
  transition: { duration: 0.2 },
};

type Props = {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  type: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  autoComplete: string;
  /** Campo vazio no último envio: fica vermelho e treme. */
  missing: boolean;
  /** Muda a cada envio para a animação de tremer tocar de novo. */
  shakeRound: number;
  maxLength?: number;
  showCounter?: boolean;
  hint?: ReactNode;
  /** Botão de mostrar/ocultar senha. */
  reveal?: { shown: boolean; onToggle: () => void; showLabel: string; hideLabel: string; keyPrefix: string };
};

export default function AuthField({ id, label, icon: Icon, type, placeholder, value, onChange, disabled, autoComplete, missing, shakeRound, maxLength, showCounter, hint, reveal }: Props) {
  const shake = `shake${shakeRound}`;
  return (
    <motion.div variants={authItemVariants}>
      <label htmlFor={id} className={cn("text-sm mb-2 block font-medium transition-colors", missing ? "text-red-400" : "text-foreground/80")}>
        {label}
      </label>

      <motion.div
        className="relative"
        animate={missing ? shake : "rest"}
        variants={{ [shake]: { x: [0, -8, 8, -5, 5, -2, 0], transition: { duration: 0.4 } }, rest: { x: 0 } }}
      >
        <Icon className={cn("absolute left-4 top-3.5 w-5 h-5", missing ? "text-red-400" : "text-muted-foreground")} />

        <input
          id={id}
          type={type}
          maxLength={maxLength}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          autoComplete={autoComplete}
          aria-invalid={missing}
          className={cn(
            "w-full bg-secondary border border-input rounded-xl py-3 pl-11 text-foreground text-sm outline-none placeholder:text-muted-foreground focus:border-purple-500 transition disabled:opacity-60",
            reveal ? "pr-11" : "pr-4",
            missing && "border-red-500 bg-red-500/5 focus:border-red-500",
          )}
        />

        {showCounter && maxLength && (
          <span className="absolute bottom-2 right-3 text-xs text-muted-foreground">{value.length}/{maxLength}</span>
        )}

        {reveal && (
          <button
            type="button"
            onClick={reveal.onToggle}
            disabled={disabled}
            aria-label={reveal.shown ? reveal.hideLabel : reveal.showLabel}
            className="absolute right-4 top-3.5 text-muted-foreground hover:text-purple-400 transition disabled:opacity-60"
          >
            <AnimatePresence mode="wait">
              <motion.div key={`${reveal.keyPrefix}-${reveal.shown ? "eye-off" : "eye"}`} {...EYE_MOTION}>
                {reveal.shown ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </motion.div>
            </AnimatePresence>
          </button>
        )}
      </motion.div>

      {hint && <p className="text-xs text-muted-foreground mt-2">{hint}</p>}
    </motion.div>
  );
}
