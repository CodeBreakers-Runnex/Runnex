import { Pencil, Star } from "lucide-react";
import type { RunningShoe } from "@/types";
import ShoeStatusBadge from "@/components/ShoeStatusBadge";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";
import { km } from "@/lib/shoeFormat";

type Props = {
  shoe: RunningShoe;
  disabled: boolean;
  onEdit: () => void;
  onMakeDefault: () => void;
};

export default function ShoeCard({ shoe, disabled, onEdit, onMakeDefault }: Props) {
  const percent = Math.min(100, shoe.usagePercent);
  const barColor = shoe.status === "worn" ? "bg-red-500" : shoe.status === "attention" ? "bg-amber-500" : "bg-primary";

  return (
    <article className={cn(GLASS_CARD_CLASS, "p-5")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words text-lg font-black">{shoe.name}</h3>
          <p className="text-xs text-muted-foreground">
            {[shoe.brand, shoe.model].filter(Boolean).join(" · ") || "Tênis de corrida"}
          </p>
        </div>
        <button disabled={disabled} aria-label={`Editar ${shoe.name}`} onClick={onEdit} className="rounded-xl p-2 text-primary">
          <Pencil size={18} />
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <ShoeStatusBadge status={shoe.status} />
        {shoe.isDefault && (
          <span className="flex items-center gap-1 text-xs font-bold text-primary">
            <Star size={13} /> Padrão
          </span>
        )}
        {shoe.manuallyWorn && <span className="text-xs text-muted-foreground">Desgaste informado</span>}
      </div>
      <p className="mt-5 font-display text-3xl font-black">
        {km(shoe.totalKm)}{" "}
        <span className="text-sm text-muted-foreground">/ {km(shoe.limitKm)} km</span>
      </p>
      <div
        role="progressbar"
        aria-label={`Uso de ${shoe.name}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${km(shoe.usagePercent)}% do limite`}
        className="mt-3 h-2 overflow-hidden rounded-full bg-secondary"
      >
        <div style={{ width: `${percent}%` }} className={`h-full rounded-full ${barColor}`} />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {km(shoe.usagePercent)}% do limite · {km(shoe.remainingKm)} km até o limite
      </p>
      <p className="mt-4 text-xs text-muted-foreground">
        {shoe.runsCount} corrida(s) vinculada(s) · {km(shoe.initialKm)} km de uso anterior
      </p>
      {shoe.purchaseDate && (
        <p className="mt-1 text-xs text-muted-foreground">
          Compra: {new Date(`${shoe.purchaseDate}T12:00:00`).toLocaleDateString("pt-BR")}
        </p>
      )}
      {!shoe.retired && !shoe.isDefault && (
        <button disabled={disabled} onClick={onMakeDefault} className="mt-4 text-sm font-bold text-primary disabled:opacity-50">
          Usar como padrão
        </button>
      )}
    </article>
  );
}
