import { motion } from "framer-motion";
import { Calendar, MapPin } from "lucide-react";
import type { RunningEvent } from "@/services/database";
import EventImage from "./EventImage";

// Banner do primeiro evento da lista.
export default function FeaturedEvent({ event, embedded }: { event: RunningEvent; embedded: boolean }) {
  return (
    <section className={`${embedded ? "px-0 mt-6" : "px-6 mt-10"}`}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="group relative h-64 rounded-3xl overflow-hidden border border-border cursor-pointer shadow-2xl"
      >
        <EventImage src={event.image} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
        <div className="absolute bottom-8 left-8 right-8 text-white">
          <div className="flex items-center gap-2 mb-3">
            <div className="bg-purple-600 px-3 py-1 rounded-full text-[9px] font-black tracking-widest uppercase shadow-lg shadow-purple-600/30">EM BREVE</div>
            <div className="bg-black/50 border border-white/10 px-3 py-1 rounded-full text-[9px] font-black tracking-widest uppercase">Geral</div>
          </div>
          <h2 className="font-display font-black text-2xl tracking-tighter uppercase mb-2 leading-none">{event.title}</h2>
          <div className="flex items-center gap-4 text-white/70 text-[10px] font-bold uppercase tracking-widest">
            <span className="flex items-center gap-1.5"><Calendar size={12} className="text-purple-500" /> {event.date}</span>
            <span className="flex items-center gap-1.5"><MapPin size={12} className="text-purple-500" /> {event.city}</span>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
