import SafeAvatar from "@/components/SafeAvatar";
import type { UserProfile } from "@/types";

export default function AthleteRow({
  athlete,
  index,
  active,
  compact = false,
}: {
  athlete: UserProfile;
  index: number;
  active: boolean;
  compact?: boolean;
}) {
  return (
    <div className={`flex items-center gap-4 rounded-2xl ${compact ? "p-3 bg-card border border-border" : "p-4"} ${active ? "border border-purple-500/35 bg-purple-500/10" : "bg-card border border-border"}`}>
      <div className="w-8 text-center font-display text-xl font-black text-purple-400">{index + 1}</div>
      <SafeAvatar src={athlete.photoURL} name={athlete.displayName || "Atleta"} className="h-11 w-11 rounded-2xl bg-card" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-black">{athlete.displayName || "Atleta"}</p>
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{athlete.level || "Iniciante"}</p>
      </div>
      <div className="text-right">
        <p className="font-display text-lg font-black">{(athlete.totalXP || 0).toLocaleString("pt-BR")}</p>
        <p className="text-[8px] font-black uppercase tracking-[0.18em] text-purple-400">XP</p>
      </div>
    </div>
  );
}
