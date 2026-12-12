import { motion } from "framer-motion";
import { Camera, MapPin } from "lucide-react";

type Props = {
  displayName: string;
  photoURL: string | null;
  levelName: string;
  location?: string | null;
  bio?: string | null;
  onEdit: () => void;
};

const ProfileHero = ({ displayName, photoURL, levelName, location, bio, onEdit }: Props) => {
  const initials = displayName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  return (
    <section className="px-6 mt-8 flex flex-col items-center text-center lg:px-0">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative rounded-[2.4rem] border border-purple-500/20 bg-purple-500/10 p-1 shadow-card"
      >
        <button
          type="button"
          onClick={onEdit}
          className="block w-32 h-32 cursor-pointer relative group overflow-hidden rounded-3xl bg-card border border-border"
          aria-label="Alterar foto de perfil"
        >
          {photoURL ? (
            <img src={photoURL} className="w-full h-full object-cover transition-all group-hover:opacity-40 group-hover:blur-[2px]" alt="avatar" />
          ) : (
            <span className="text-4xl font-black font-display text-purple-500 w-full h-full flex items-center justify-center transition-all group-hover:opacity-40">{initials}</span>
          )}
          <div className="absolute inset-0 hidden group-hover:flex items-center justify-center">
            <Camera size={32} className="text-foreground drop-shadow-md" />
          </div>
        </button>
        <div className="absolute -bottom-2 left-1/2 bg-purple-600 px-4 py-1 rounded-full text-[10px] font-black tracking-widest border-2 border-background -translate-x-1/2 shadow-card whitespace-nowrap z-10 text-white">
          LEVEL {levelName.toUpperCase()}
        </div>
      </motion.div>

      <motion.h2
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12, duration: 0.35 }}
        className="mt-8 font-display font-black text-3xl tracking-tighter uppercase"
      >
        {displayName}
      </motion.h2>
      <div className="mt-3 flex items-center gap-1.5 rounded-full bg-card border border-border px-3 py-1.5 text-muted-foreground text-[10px] font-bold uppercase tracking-widest">
        <MapPin size={12} className="text-purple-500" />
        {location || "São Paulo, SP"}
      </div>
      <p className="mt-6 text-sm text-muted-foreground max-w-xs leading-relaxed">
        {bio || "Apaixonado por corrida e desafios urbanos."}
      </p>
    </section>
  );
};

export default ProfileHero;
