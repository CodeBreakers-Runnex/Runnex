import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

// Manchas de cor flutuando atrás do cartão das telas de login/cadastro.
// `fixed` mantém o fundo parado quando a página rola (cadastro).
export default function AuthBackground({ fixed = false }: { fixed?: boolean }) {
  return (
    <div className={cn("inset-0 overflow-hidden", fixed ? "fixed pointer-events-none" : "absolute")}>
      <motion.div
        animate={{ x: [0, 50, 0], y: [0, 30, 0] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-10 left-10 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl"
      />
      <motion.div
        animate={{ x: [0, -40, 0], y: [0, 40, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-10 right-10 w-80 h-80 bg-pink-500/20 rounded-full blur-3xl"
      />
    </div>
  );
}
