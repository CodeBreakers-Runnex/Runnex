// Corrida em tela cheia: números grandes para ler de relance, correndo.
import { useMemo } from "react";
import { Minimize2 } from "lucide-react";
import { computeSplits, splitPace, type SplitSample } from "@/lib/runSplits";
import { cn } from "@/lib/utils";

type Props = {
  time: string;
  distance: number;
  seconds: number;
  samples: SplitSample[];
  onCollapse: () => void;
};

const VISIBLE_SPLITS = 3;

const LiveRunPanel = ({ time, distance, seconds, samples, onCollapse }: Props) => {
  const splits = useMemo(() => computeSplits(samples), [samples]);
  const last = splits[splits.length - 1];
  const current = last && !last.complete ? last : undefined;
  const currentKm = Math.floor(distance + 1e-6) + 1;
  const firstKm = Math.max(1, currentKm - VISIBLE_SPLITS + 1);

  return (
    <section aria-label="Corrida em andamento" className="flex min-h-0 flex-1 flex-col px-4 pb-1 pt-3">
      <div className="relative flex items-center justify-center">
        <button
          type="button"
          onClick={onCollapse}
          aria-label="Mostrar mapa"
          className="absolute left-0 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card text-foreground active:scale-95 transition-transform"
        >
          <Minimize2 size={20} />
        </button>
        <p className="font-display text-[clamp(2.25rem,12vw,4rem)] font-bold leading-none tabular-nums" aria-label={`Tempo ${time}`}>{time}</p>
      </div>

      <div className="flex flex-1 flex-col items-center justify-evenly py-3 text-center">
        <BigNumber value={splitPace(current)} label={`Ritmo do km ${currentKm} (/km)`} />
        <BigNumber value={distance.toFixed(2).replace(".", ",")} label="Distância (km)" highlight />
        <p className="text-base text-muted-foreground">
          Ritmo médio <span className="font-display font-bold tabular-nums text-foreground">{splitPace({ km: 0, distanceKm: distance, seconds, complete: false })}</span> /km
        </p>
      </div>

      <div>
        <ol className="grid grid-cols-3 gap-2">
          {Array.from({ length: VISIBLE_SPLITS }, (_, i) => {
            const km = firstKm + i;
            const split = splits.find((item) => item.km === km);
            const progress = split?.complete ? 1 : km === currentKm ? distance - (currentKm - 1) : 0;
            return (
              <li key={km} className="text-center">
                <p className="mb-1 h-5 font-display text-sm font-bold tabular-nums">{split ? splitPace(split) : ""}</p>
                <div className="h-2.5 overflow-hidden rounded-full bg-secondary">
                  <div className={cn("h-full rounded-full", split?.complete ? "bg-purple-600" : "bg-purple-400")} style={{ width: `${Math.min(1, Math.max(0, progress)) * 100}%` }} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">km {km}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
};

const BigNumber = ({ value, label, highlight }: { value: string; label: string; highlight?: boolean }) => (
  <div>
    <p className={cn("font-display text-[clamp(4rem,min(24vw,15vh),8rem)] font-bold leading-none tracking-tight tabular-nums", highlight && "text-purple-400")}>{value}</p>
    <p className="mt-2 text-base text-muted-foreground">{label}</p>
  </div>
);

export default LiveRunPanel;
