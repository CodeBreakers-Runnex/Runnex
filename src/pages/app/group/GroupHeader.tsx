import { ArrowLeft, MessageSquare, Rss, Settings, Users } from "lucide-react";
import SafeAvatar from "@/components/SafeAvatar";
import type { RunningGroup } from "@/types";

export type GroupTab = "feed" | "chat";

type Props = {
  group: RunningGroup;
  mobileTab: GroupTab;
  onTab: (tab: GroupTab) => void;
  onBack: () => void;
  onOptions: () => void;
};

// Cabeçalho do grupo: voltar, foto, nome, membros, opções, descrição e as
// abas Feed/Chat do celular.
export default function GroupHeader({ group, mobileTab, onTab, onBack, onOptions }: Props) {
  return (
  <header className="bg-card border-b border-border sticky top-0 z-40 px-5 py-4">
    <div className="flex items-center gap-3">
      <button
        onClick={onBack}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-card border border-border text-muted-foreground"
        aria-label="Voltar"
      >
        <ArrowLeft size={18} />
      </button>

      <SafeAvatar src={group.photoURL} name={group.name} className="h-12 w-12 shrink-0 rounded-2xl border border-purple-500/30 bg-card" imageClassName="rounded-2xl" />

      <div className="min-w-0 flex-1">
        <h1 className="truncate font-display text-xl font-black">{group.name}</h1>
        <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
          <Users size={11} className="text-purple-500" /> {group.membersCount} membros
        </p>
      </div>

      <button
        onClick={onOptions}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-card border border-border text-muted-foreground"
        aria-label="Opções do grupo"
      >
        <Settings size={18} />
      </button>
    </div>

    {group.description && (
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{group.description}</p>
    )}

    <div className="mt-4 grid grid-cols-2 gap-2 lg:hidden">
      {([
        { id: "feed" as const, label: "Feed", icon: Rss },
        { id: "chat" as const, label: "Chat", icon: MessageSquare },
      ]).map((tab) => (
        <button
          key={tab.id}
          onClick={() => onTab(tab.id)}
          className={`flex items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-[10px] font-black uppercase tracking-widest transition ${
            mobileTab === tab.id ? "bg-purple-600 text-white" : "bg-card border border-border text-muted-foreground"
          }`}
        >
          <tab.icon size={14} />
          {tab.label}
        </button>
      ))}
    </div>
  </header>
  );
}
