import { Loader2, Lock, MapPin, Plus, Users, Zap } from "lucide-react";
import type { FeedActivity, RunningGroup, UserProfile } from "@/types";
import { formatCardDate } from "@/lib/feed-utils";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";
import AthleteRow from "@/components/social/AthleteRow";

type Props = {
  groups: RunningGroup[];
  loading: boolean;
  joinedGroups: string[];
  selectedGroupId: string | null;
  selectedGroup: RunningGroup | null;
  groupFeed: FeedActivity[];
  groupLeaderboard: UserProfile[];
  detailsLoading: boolean;
  joiningGroupId: string | null;
  userUid?: string;
  onSelect: (groupId: string) => void;
  onCreate: () => void;
  onJoin: (group: RunningGroup) => void;
  onLeave: (group: RunningGroup) => void;
  onOpen: (groupId: string) => void;
};

const Spinner = ({ size, className = "" }: { size: number; className?: string }) => (
  <Loader2 className={cn("animate-spin text-purple-500", className)} size={size} />
);

const EmptyNote = ({ children }: { children: string }) => (
  <p className="py-5 text-center text-xs font-black uppercase tracking-[0.16em] text-muted-foreground/70">{children}</p>
);

export default function GroupsTab(props: Props) {
  const { groups, loading, joinedGroups, selectedGroupId, selectedGroup, groupFeed, groupLeaderboard, detailsLoading, joiningGroupId, userUid } = props;
  const isJoined = selectedGroup ? joinedGroups.includes(selectedGroup.id) : false;

  return (
    <section>
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="text-[9px] font-black uppercase tracking-[0.22em] text-muted-foreground">Comunidades</p>
          <h2 className="mt-1 font-display text-3xl font-black">Grupos reais</h2>
        </div>
        <button onClick={props.onCreate} className="bg-purple-600 text-white flex h-11 w-11 items-center justify-center rounded-2xl" aria-label="Criar grupo">
          <Plus size={18} />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Spinner size={32} />
        </div>
      ) : (
        <>
          <div className="mb-5 flex gap-3 overflow-x-auto no-scrollbar">
            {groups.map((group) => (
              <button
                key={group.id}
                onClick={() => props.onSelect(group.id)}
                className={`min-w-[180px] rounded-2xl p-4 text-left transition ${
                  selectedGroupId === group.id ? "border border-purple-500/50 bg-purple-500/15" : "bg-card border border-border"
                }`}
              >
                <p className="flex items-center gap-1.5 truncate font-display text-lg font-black">
                  {group.isPrivate && <Lock size={13} className="shrink-0 text-purple-400" aria-label="Grupo privado" />}
                  <span className="truncate">{group.name}</span>
                </p>
                <p className="mt-1 flex items-center gap-1 text-[9px] font-black uppercase tracking-[0.14em] text-muted-foreground">
                  <MapPin size={10} className="text-purple-500" />
                  {group.city}
                </p>
                <p className="mt-3 text-[10px] font-black text-purple-400">{group.membersCount + (joinedGroups.includes(group.id) && !group.memberIds.includes(userUid || "") ? 1 : 0)} membros</p>
              </button>
            ))}
          </div>

          {selectedGroup && (
            <div className="space-y-5">
              <div className={cn(GLASS_CARD_CLASS, "p-5")}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="mb-2 inline-flex rounded-full border border-purple-500/25 bg-purple-500/10 px-3 py-1 text-[9px] font-black uppercase text-purple-300">
                      {selectedGroup.tag}
                    </div>
                    <h3 className="font-display text-2xl font-black">{selectedGroup.name}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{selectedGroup.description || "Grupo de corrida no Runnex."}</p>
                  </div>
                  <Users size={28} className="text-purple-500" />
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-secondary/60 border border-input p-3">
                    <p className="font-display text-2xl font-black">{selectedGroup.membersCount}</p>
                    <p className="text-[8px] font-black uppercase tracking-[0.18em] text-muted-foreground/70">membros</p>
                  </div>
                  <div className="rounded-2xl bg-secondary/60 border border-input p-3">
                    <p className="font-display text-2xl font-black">{selectedGroup.weeklyKm.toFixed(0)}</p>
                    <p className="text-[8px] font-black uppercase tracking-[0.18em] text-muted-foreground/70">km semanais</p>
                  </div>
                </div>

                <button
                  onClick={() => (isJoined ? props.onLeave(selectedGroup) : props.onJoin(selectedGroup))}
                  disabled={joiningGroupId === selectedGroup.id}
                  className={`mt-5 flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-xs font-black uppercase tracking-widest transition disabled:opacity-60 ${
                    isJoined ? "border border-green-500/30 bg-green-500/10 text-green-400" : "bg-purple-600 text-white"
                  }`}
                >
                  {joiningGroupId === selectedGroup.id ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
                  {isJoined ? "Sair do grupo" : "Entrar no grupo"}
                </button>

                {isJoined && (
                  <button
                    onClick={() => props.onOpen(selectedGroup.id)}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-purple-500/30 bg-purple-500/10 py-4 text-xs font-black uppercase tracking-widest text-purple-300 transition"
                  >
                    <Users size={14} />
                    Abrir grupo
                  </button>
                )}
              </div>

              <div className={cn(GLASS_CARD_CLASS, "p-5")}>
                <h4 className="font-display text-lg font-black">Ranking do grupo</h4>
                <div className="mt-4 space-y-3">
                  {detailsLoading ? (
                    <Spinner size={24} className="mx-auto" />
                  ) : groupLeaderboard.length === 0 ? (
                    <EmptyNote>Entre no grupo para iniciar o ranking</EmptyNote>
                  ) : (
                    groupLeaderboard.slice(0, 5).map((athlete, index) => <AthleteRow key={athlete.uid} athlete={athlete} index={index} active={athlete.uid === userUid} compact />)
                  )}
                </div>
              </div>

              <div className={cn(GLASS_CARD_CLASS, "p-5")}>
                <h4 className="font-display text-lg font-black">Feed do grupo</h4>
                <div className="mt-4 space-y-3">
                  {detailsLoading ? (
                    <Spinner size={24} className="mx-auto" />
                  ) : groupFeed.length === 0 ? (
                    <EmptyNote>Sem corridas recentes neste grupo</EmptyNote>
                  ) : (
                    groupFeed.map((activity) => (
                      <div key={activity.id} className={cn(GLASS_CARD_CLASS, "rounded-2xl p-4")}>
                        <div className="flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-black">{activity.userName}</p>
                            <p className="text-[10px] text-muted-foreground">{formatCardDate(activity.timestamp, activity.createdAtMs)}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-display text-xl font-black text-purple-400">{activity.distance.toFixed(2)}</p>
                            <p className="text-[8px] font-black uppercase tracking-[0.18em] text-muted-foreground/70">km</p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
