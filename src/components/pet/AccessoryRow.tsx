import { Check, Loader2, Lock } from "lucide-react";
import { ACCESSORY_SLOTS, RARITY_INFO, type PetAccessory } from "@/lib/pet";

export default function AccessoryRow({
  accessory,
  equipped,
  locked,
  busy,
  onAction,
  actionLabel,
  lockedHint,
  disabled,
}: {
  accessory: PetAccessory;
  equipped: boolean;
  locked: boolean;
  busy: boolean;
  onAction?: () => void;
  actionLabel?: string;
  lockedHint?: string;
  disabled?: boolean;
}) {
  return (
    <div className={`flex items-center gap-4 rounded-2xl bg-card border p-4 ${equipped ? "border-purple-500/50" : "border-border"} ${locked ? "opacity-50" : ""}`}>
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-secondary/60 border border-input text-2xl">
        {locked ? (
          <Lock size={18} className="text-muted-foreground" />
        ) : accessory.image ? (
          <img src={accessory.image} alt="" className="h-10 w-10 object-contain" />
        ) : (
          accessory.emoji
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-black">{accessory.label}</p>
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
          {locked ? lockedHint : ACCESSORY_SLOTS.find((slot) => slot.id === accessory.slot)?.label}
          {!locked && accessory.rarity && (
            <span className={`ml-2 ${RARITY_INFO[accessory.rarity].className}`}>· {RARITY_INFO[accessory.rarity].label}</span>
          )}
        </p>
      </div>
      {!locked && onAction && (
        <button
          onClick={onAction}
          disabled={busy || disabled}
          className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[10px] font-black uppercase tracking-widest transition disabled:opacity-50 ${
            equipped ? "bg-purple-600 text-white" : "bg-secondary border border-input text-foreground/80"
          }`}
        >
          {busy ? <Loader2 size={12} className="animate-spin" /> : equipped ? <Check size={12} /> : null}
          {actionLabel}
        </button>
      )}
    </div>
  );
}
