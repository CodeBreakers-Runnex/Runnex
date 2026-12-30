import { motion } from "framer-motion";
import { CheckCircle, ChevronRight, Clock, ExternalLink, MapPin, Tag, Users } from "lucide-react";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";
import type { EventWithDistance } from "@/lib/eventFilters";
import EventImage from "./EventImage";

type Props = {
  event: EventWithDistance;
  index: number;
  enrolled: boolean;
  userCity: string;
  onJoin: () => void;
};

export default function EventCard({ event, index, enrolled, userCity, onJoin }: Props) {
  const isLocal = userCity && event.city.toLowerCase().includes(userCity.split(",")[0].toLowerCase().trim());
  const distanceKm = event.distanceKm;
  const hasOfficialUrl = Boolean(event.officialUrl || event.sourceUrl);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className={cn(GLASS_CARD_CLASS, "p-5 flex flex-col gap-6 transition-all", isLocal && "border-purple-500/30 bg-purple-500/5")}
    >
      <div className="flex items-center gap-5">
        <div className="w-24 h-24 rounded-2xl overflow-hidden border border-border relative flex-shrink-0">
          <EventImage src={event.image} className="w-full h-full object-cover" />
          <div className="absolute top-2 left-2 bg-black/60 p-1.5 rounded-xl border border-white/10">
            <Tag size={12} className="text-purple-500" />
          </div>
          {(isLocal || typeof distanceKm === "number") && (
            <div className="absolute bottom-0 left-0 right-0 bg-purple-600 text-[7px] font-black text-center py-0.5">
              {typeof distanceKm === "number" ? `${distanceKm.toFixed(0)} KM` : "PERTO DE VOCE"}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-display font-black text-lg tracking-tighter uppercase truncate leading-tight mb-1">{event.title}</h4>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 text-muted-foreground text-[9px] font-bold tracking-widest uppercase leading-none">
              <Clock size={10} className="text-purple-500" /> {event.date} • 07:00 AM
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground text-[9px] font-bold tracking-widest uppercase leading-none mt-1">
              <MapPin size={10} className="text-purple-500" /> {event.location}
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground text-[9px] font-bold tracking-widest uppercase leading-none mt-1">
              <ExternalLink size={10} className="text-purple-500" /> {event.source || "Fonte oficial"}
              {event.verified ? " · verificado" : ""}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-6 border-t border-border/50">
        <div className="flex items-center gap-4">
          <div className="flex flex-col">
            <p className="text-[9px] font-black text-muted-foreground/70 uppercase tracking-widest leading-none mb-1">Inscrição</p>
            <p className="text-sm font-black text-purple-500 uppercase leading-none">{event.price}</p>
          </div>
          <div className="w-[1px] h-6 bg-border/50" />
          <div className="flex flex-col">
            <p className="text-[9px] font-black text-muted-foreground/70 uppercase tracking-widest leading-none mb-1">Salvos</p>
            <div className="flex items-center gap-1 leading-none">
              <Users size={10} className="text-muted-foreground" />
              <span className="text-[10px] font-black text-foreground">{event.participantsCount}</span>
            </div>
          </div>
        </div>

        <button
          onClick={onJoin}
          className={`h-12 px-6 rounded-full flex items-center justify-center gap-2 transition-all shadow-lg ${
            enrolled
              ? "bg-green-500/20 border border-green-500/30 text-green-500"
              : "bg-purple-600 text-white border border-purple-500 shadow-purple-600/20 hover:scale-105 active:scale-95"
          }`}
        >
          {enrolled ? (
            <><CheckCircle size={16} /> <span className="text-[10px] font-black tracking-widest uppercase">{hasOfficialUrl ? "Abrir site" : "Salvo"}</span></>
          ) : (
            <><span className="text-[10px] font-black tracking-widest uppercase">{hasOfficialUrl ? "Site oficial" : "Salvar"}</span> <ChevronRight size={16} strokeWidth={3} /></>
          )}
        </button>
      </div>
    </motion.div>
  );
}
