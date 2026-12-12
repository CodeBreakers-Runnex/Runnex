import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2, Users } from "lucide-react";
import type { RunningGroup } from "@/types";
import SafeAvatar from "@/components/SafeAvatar";

export function LoadingScreen() {
  return (
    <div className="app-shell flex flex-col items-center justify-center gap-4">
      <Loader2 className="animate-spin text-purple-500" size={40} />
      <p className="text-[10px] font-black text-muted-foreground tracking-[0.2em] uppercase">Carregando grupo...</p>
    </div>
  );
}

export function StateScreen({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionLoading,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionLoading?: boolean;
}) {
  const navigate = useNavigate();
  return (
    <div className="app-shell flex flex-col items-center justify-center gap-5 px-6 text-center safe-top">
      <div className="flex h-20 w-20 items-center justify-center rounded-full border border-purple-500/20 bg-purple-500/10 text-purple-500">
        {icon}
      </div>
      <div>
        <p className="font-display text-xl font-black uppercase tracking-tighter">{title}</p>
        <p className="mt-2 max-w-xs text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate("/social")}
          className="rounded-xl border border-border bg-card px-6 py-3 text-xs font-black uppercase tracking-widest text-foreground/80"
        >
          Voltar aos grupos
        </button>
        {actionLabel && onAction && (
          <button
            onClick={onAction}
            disabled={actionLoading}
            className="flex items-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-700 transition px-6 py-3 text-xs font-black uppercase tracking-widest text-white disabled:opacity-60"
          >
            {actionLoading && <Loader2 size={14} className="animate-spin" />}
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export function JoinGroupScreen({ group, joining, onBack, onJoin }: {
  group: RunningGroup;
  joining: boolean;
  onBack: () => void;
  onJoin: () => void;
}) {
  return (
    <div className="app-shell relative flex flex-col items-center justify-center gap-5 px-6 text-center safe-top">
      <button
        onClick={onBack}
        className="absolute left-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-card border border-border text-muted-foreground"
        aria-label="Voltar"
      >
        <ArrowLeft size={18} />
      </button>

      <SafeAvatar src={group.photoURL} name={group.name} className="h-24 w-24 rounded-3xl border border-purple-500/20 bg-card" fallbackClassName="text-2xl font-black text-purple-500" />

      <div>
        <p className="font-display text-2xl font-black uppercase tracking-tighter">{group.name}</p>
        <p className="mt-1 text-xs font-bold uppercase tracking-widest text-muted-foreground">{group.city} · {group.membersCount} membros</p>
        {group.description && <p className="mt-3 max-w-xs text-sm text-muted-foreground">{group.description}</p>}
      </div>

      <p className="text-xs font-black uppercase tracking-widest text-muted-foreground/70">Você ainda não participa deste grupo</p>

      <button
        onClick={onJoin}
        disabled={joining}
        className="flex items-center gap-2 rounded-2xl bg-purple-600 hover:bg-purple-700 transition px-8 py-4 text-xs font-black uppercase tracking-widest text-white disabled:opacity-60"
      >
        {joining ? <Loader2 size={16} className="animate-spin" /> : <Users size={16} />}
        Entrar no grupo
      </button>
    </div>
  );
}
