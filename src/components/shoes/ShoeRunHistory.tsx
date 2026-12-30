import { Loader2 } from "lucide-react";
import type { FeedActivity, RunningShoe } from "@/types";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";
import { toDateSafe } from "@/lib/feed-utils";
import { km } from "@/lib/shoeFormat";

type Props = {
  runs: FeedActivity[];
  shoes: RunningShoe[];
  disabled: boolean;
  assigningRunId: string | null;
  onAssign: (run: FeedActivity, shoeId: string) => void;
};

// Últimas 50 corridas com um seletor para vincular/corrigir o tênis de cada uma.
export default function ShoeRunHistory({ runs, shoes, disabled, assigningRunId, onAssign }: Props) {
  return (
    <section className="mt-8" aria-labelledby="shoe-history-title">
      <h2 id="shoe-history-title" className="text-lg font-black">Tênis das corridas recentes</h2>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">
        Vincule ou corrija o tênis nas últimas 50 corridas. Os totais dos tênis incluem todo o histórico vinculado.
      </p>
      {runs.length === 0 ? (
        <p className="text-sm text-muted-foreground">Você ainda não tem corridas salvas.</p>
      ) : (
        <div className="space-y-3">
          {runs.map((run) => (
            <div key={run.id} className={cn(GLASS_CARD_CLASS, "flex flex-wrap items-center gap-3 p-4")}>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{km(run.distance)} km · {run.time}</p>
                <p className="text-xs text-muted-foreground">{toDateSafe(run.timestamp)?.toLocaleDateString("pt-BR") ?? "Corrida"}</p>
              </div>
              <label className="text-xs text-muted-foreground">
                Tênis desta corrida
                <select
                  aria-label={`Tênis da corrida ${run.id}`}
                  disabled={disabled}
                  value={run.shoeId ?? ""}
                  onChange={(e) => onAssign(run, e.target.value)}
                  className="mt-1 block w-full max-w-xs rounded-xl border border-input bg-background p-2 text-sm text-foreground"
                >
                  <option value="">Sem tênis vinculado</option>
                  {shoes
                    .filter((shoe) => !shoe.retired || shoe.id === run.shoeId)
                    .map((shoe) => (
                      <option key={shoe.id} value={shoe.id}>
                        {shoe.name}
                        {shoe.retired ? " (aposentado)" : ""}
                      </option>
                    ))}
                </select>
              </label>
              {assigningRunId === run.id && <Loader2 size={16} className="animate-spin" aria-label="Atualizando tênis" />}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
