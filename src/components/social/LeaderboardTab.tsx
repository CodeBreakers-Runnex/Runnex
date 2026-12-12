import { ChevronDown, Loader2, Trophy } from "lucide-react";
import type { UserProfile } from "@/types";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";
import AthleteRow from "@/components/social/AthleteRow";

type Props = {
  ranking: UserProfile[];
  loading: boolean;
  canLoadMore: boolean;
  onLoadMore: () => void;
  userUid?: string;
};

export default function LeaderboardTab({ ranking, loading, canLoadMore, onLoadMore, userUid }: Props) {
  return (
    <section>
      <div className={cn(GLASS_CARD_CLASS, "mb-5 p-5")}>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[9px] font-black uppercase tracking-[0.22em] text-purple-300">Leaderboard</p>
            <h2 className="mt-1 font-display text-3xl font-black">Top corredores</h2>
          </div>
          <Trophy size={28} className="text-purple-400" />
        </div>
      </div>

      <div className="space-y-3">
        {loading && ranking.length === 0 ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="animate-spin text-purple-500" size={32} />
          </div>
        ) : ranking.length === 0 ? (
          <div className={cn(GLASS_CARD_CLASS, "p-10 text-center")}>
            <Trophy className="mx-auto text-muted-foreground/50" size={36} />
            <p className="mt-4 text-xs font-black uppercase tracking-[0.2em] text-muted-foreground">Ranking vazio por enquanto</p>
          </div>
        ) : (
          ranking.map((athlete, index) => (
            <AthleteRow key={athlete.uid} athlete={athlete} index={index} active={athlete.uid === userUid} />
          ))
        )}
      </div>

      {canLoadMore && (
        <button
          onClick={onLoadMore}
          disabled={loading}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-card border border-border py-4 text-xs font-black uppercase tracking-widest text-foreground/80 disabled:opacity-60"
        >
          {loading ? <Loader2 size={14} className="animate-spin text-purple-500" /> : <ChevronDown size={14} className="text-purple-500" />}
          Ver mais
        </button>
      )}
    </section>
  );
}
