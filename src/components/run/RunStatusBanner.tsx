// Faixa de estado da corrida: amarela na pausa, azul enquanto o GPS não está
// bom. Com tudo certo, não aparece.
import { Pause, SatelliteDish } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = { isPaused: boolean; isSimulating: boolean; hasPosition: boolean; gpsAccuracy: number | null };

const MAX_GOOD_ACCURACY_M = 50;

const RunStatusBanner = ({ isPaused, isSimulating, hasPosition, gpsAccuracy }: Props) => {
  const weak = gpsAccuracy !== null && gpsAccuracy > MAX_GOOD_ACCURACY_M;
  const text = isPaused ? "Pausado" : isSimulating || (hasPosition && !weak) ? null : weak ? "Sinal de GPS fraco" : "Buscando sinal de GPS";
  const Icon = isPaused ? Pause : SatelliteDish;
  return (
    <div role="status">
      {text && (
        <p className={cn("flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold", isPaused ? "bg-yellow-400 text-black" : "bg-blue-800 text-white")}>
          <Icon size={16} aria-hidden="true" /> {text}
        </p>
      )}
    </div>
  );
};

export default RunStatusBanner;
