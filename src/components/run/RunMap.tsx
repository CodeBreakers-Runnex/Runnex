import { useEffect, type ReactNode } from "react";
import { MapContainer, TileLayer, Polyline, useMap, Circle } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { motion, AnimatePresence } from "framer-motion";
import { Map as MapIcon, Navigation, Zap } from "lucide-react";
import { darkMapTiles } from "@/lib/mapTiles";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";

// Componente de nível de módulo (não recriado a cada render da tela de
// corrida, que re-renderiza a cada segundo/ponto de GPS).
const RecenterMap = ({ coords }: { coords: [number, number] }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(coords);
  }, [coords, map]);
  return null;
};

type Props = {
  path: [number, number][];
  currentPos: [number, number] | null;
  isRunning: boolean;
  isPaused: boolean;
  isSimulating: boolean;
  trackingStatus: string;
  gpsAccuracy: number | null;
  pace: string;
  calories: string;
  /** Muda a cada troca de conta para reiniciar as animações. */
  animationKey?: string;
};

const RunMap = ({ path, currentPos, isRunning, isPaused, isSimulating, trackingStatus, gpsAccuracy, pace, calories, animationKey }: Props) => (
  <motion.div
    initial={{ opacity: 0, y: 18, scale: 0.985 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1], delay: 0.08 }}
    className={cn(GLASS_CARD_CLASS, "flex-1 relative mx-4 mt-3 min-h-[180px] overflow-hidden shadow-inner group")}
  >
    <MapContainer
      center={[-23.5505, -46.6333]} // Padrão SP
      zoom={16}
      style={{ height: "100%", width: "100%", position: "absolute", top: 0, left: 0 }}
      zoomControl={false}
      attributionControl={false}
    >
      <TileLayer {...darkMapTiles} />
      {path.length > 0 && <Polyline positions={path} color="#9333ea" weight={6} opacity={0.8} />}
      {currentPos && (
        <>
          <Circle center={currentPos} radius={10} pathOptions={{ color: "#9333ea", fillColor: "#9333ea", fillOpacity: 0.8 }} />
          <RecenterMap coords={currentPos} />
        </>
      )}

      {/* Fallback Overlay se não houver GPS ou ainda não carregou a primeira posição */}
      {!currentPos && !isSimulating && (
        <div className="absolute inset-0 flex items-center justify-center bg-card/60 backdrop-blur-md z-[1000] pointer-events-none">
          <div className="text-center">
            <div className="w-20 h-20 rounded-full bg-purple-500/10 flex items-center justify-center border border-purple-500/20 mx-auto mb-4 animate-float animate-soft-glow">
              <Navigation size={32} className="text-purple-500" />
            </div>
            <p className="text-muted-foreground text-[10px] font-black uppercase tracking-widest">
              {isRunning ? "BUSCANDO SINAL GPS..." : "AGUARDANDO SINAL GPS..."}
            </p>
          </div>
        </div>
      )}
    </MapContainer>

    <div className="absolute bottom-3 left-3 right-3 z-[1002] flex items-center justify-between rounded-2xl bg-card/80 backdrop-blur-xl border border-border px-3 py-2">
      <div className="flex items-center gap-2">
        <span className={`h-2.5 w-2.5 rounded-full ${isPaused ? "bg-yellow-400" : currentPos ? "bg-green-400 animate-status-pulse" : isRunning ? "bg-purple-400 animate-status-pulse" : "bg-zinc-600"}`} />
        <span className="text-[9px] font-black uppercase tracking-widest text-foreground/80">
          {isPaused ? "Pausado" : trackingStatus}
        </span>
      </div>
      <span className="text-[9px] font-black uppercase tracking-widest text-purple-400">
        {gpsAccuracy ? `${gpsAccuracy.toFixed(0)}m` : `${path.length} pontos`}
      </span>
    </div>

    {/* Floating Mini Stats Group */}
    <AnimatePresence key={animationKey}>
      {isRunning && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="absolute top-3 left-3 right-3 grid grid-cols-2 gap-2 z-[1002]"
        >
          <MiniStat icon={<MapIcon size={18} />} tone="bg-purple-500/20 text-purple-400" label="Pace" value={pace} />
          <MiniStat icon={<Zap size={18} />} tone="bg-orange-500/20 text-orange-400" label="Calorias" value={`${calories} kcal`} />
        </motion.div>
      )}
    </AnimatePresence>
  </motion.div>
);

const MiniStat = ({ icon, tone, label, value }: { icon: ReactNode; tone: string; label: string; value: string }) => (
  <div className={cn(GLASS_CARD_CLASS, "p-2.5 flex items-center gap-2.5")}>
    <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center", tone)}>{icon}</div>
    <div>
      <p className="text-[8px] font-black text-muted-foreground uppercase leading-none mb-1">{label}</p>
      <p className="text-sm font-black font-display leading-none">{value}</p>
    </div>
  </div>
);

export default RunMap;
