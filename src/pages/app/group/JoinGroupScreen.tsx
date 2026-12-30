import { ArrowLeft, Loader2, Users } from "lucide-react";
import SafeAvatar from "@/components/SafeAvatar";
import type { RunningGroup } from "@/types";
import { JoinCodeModal } from "@/pages/app/group/GroupCodeModals";

type Props = {
  group: RunningGroup;
  joining: boolean;
  codeOpen: boolean;
  codeError: string | null;
  onBack: () => void;
  onJoin: () => void;
  onSubmitCode: (code: string) => void;
  onCloseCode: () => void;
};

// Quem ainda não é membro: dados do grupo e "Entrar no grupo" (pede o
// código quando o grupo é privado).
export default function JoinGroupScreen({ group, joining, codeOpen, codeError, onBack, onJoin, onSubmitCode, onCloseCode }: Props) {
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

    <JoinCodeModal
      open={codeOpen}
      onClose={onCloseCode}
      onSubmit={onSubmitCode}
      submitting={joining}
      error={codeError}
      groupName={group.name}
    />
  </div>
  );
}
