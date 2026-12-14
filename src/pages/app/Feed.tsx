import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Loader2, Play, RotateCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useFeed } from "@/hooks/useFeed";
import { useNotices } from "@/hooks/useNotices";
import NoticesSheet from "@/components/notices/NoticesSheet";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import ActivityCard from "@/components/ActivityCard";
import { getBestUserPhotoURL } from "@/lib/user-photo";
import FeedHeader from "@/components/feed/FeedHeader";
import FeedSearchResults from "@/components/feed/FeedSearchResults";
import ActiveAthletes from "@/components/feed/ActiveAthletes";
import LoadRetry from "@/components/LoadRetry";

const PULL_THRESHOLD = 70;

const Feed = ({ embedded = false }: { embedded?: boolean }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const feed = useFeed(user);
  const { notices, refresh: refreshNotices } = useNotices(user);
  const [noticesOpen, setNoticesOpen] = useState(false);
  // As curtidas contam como vistas ao abrir o sino; guarda se havia novas
  // para mostrar o item "Curtidas novas" na lista aberta.
  const [likesAtOpen, setLikesAtOpen] = useState(false);
  const { activities, athletes, loading } = feed;
  const [query, setQuery] = useState("");
  const { refreshing, pullDist } = usePullToRefresh(feed.refresh);

  const filteredActivities = useMemo(() => {
    if (!query.trim()) return activities;
    const q = query.toLowerCase();
    return activities.filter((a) => a.userName?.toLowerCase().includes(q));
  }, [activities, query]);

  const filteredAthletes = useMemo(() => {
    if (!query.trim()) return athletes;
    const q = query.toLowerCase();
    return athletes.filter((a) => a.name?.toLowerCase().includes(q));
  }, [athletes, query]);

  const isSearchActive = query.trim().length > 0;

  return (
    <div className={`${embedded ? "min-h-0" : "app-shell"} ${embedded ? "pb-4" : "pb-28 safe-top"}`}>
      <AnimatePresence>
        {(pullDist > 10 || refreshing) && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: Math.min(pullDist, 56), opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="flex items-center justify-center bg-purple-500/10 border-b border-purple-500/20 overflow-hidden"
          >
            <div className={`flex items-center gap-2 text-purple-400 text-xs font-black uppercase tracking-widest ${refreshing ? "animate-pulse" : ""}`}>
              <RotateCw size={13} className={refreshing ? "animate-spin" : ""} />
              <span>{pullDist >= PULL_THRESHOLD || refreshing ? "Atualizando..." : "Puxe para atualizar"}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!embedded && (
        <FeedHeader
          displayName={user?.displayName || "Corredor"}
          photoURL={getBestUserPhotoURL(user)}
          hasNewLikes={feed.hasNewLikes || notices.length > 0}
          stats={feed.stats}
          query={query}
          onQueryChange={setQuery}
          onProfile={() => navigate("/profile")}
          onBell={() => {
            setLikesAtOpen(feed.hasNewLikes);
            feed.markLikesSeen();
            void refreshNotices();
            setNoticesOpen(true);
          }}
        />
      )}

      <AnimatePresence mode="wait">
        {isSearchActive ? (
          <FeedSearchResults key="search-results" query={query} athletes={filteredAthletes} activities={filteredActivities} />
        ) : (
          <motion.div key="feed" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <AnimatePresence>
              {!loading && athletes.length > 0 && <ActiveAthletes athletes={athletes} onSelect={setQuery} />}
            </AnimatePresence>

            <section className="px-5 mt-6 space-y-6">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-24 gap-4">
                  <Loader2 className="animate-spin text-purple-500" size={36} />
                  <p className="text-muted-foreground font-display tracking-widest text-xs uppercase">Carregando Feed...</p>
                </div>
              ) : feed.feedError && activities.length === 0 ? (
                <LoadRetry
                  className="py-24"
                  message="Não foi possível carregar o feed."
                  retryLabel="Tentar carregar o feed de novo"
                  onRetry={feed.retryFeed}
                />
              ) : activities.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col items-center justify-center py-24 gap-5 text-center"
                >
                  <div className="w-20 h-20 rounded-full bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                    <Play size={32} className="text-purple-500 fill-current ml-1" />
                  </div>
                  <div>
                    <p className="font-display font-black text-xl text-foreground uppercase tracking-tighter">Nenhuma corrida ainda</p>
                    <p className="text-muted-foreground text-xs mt-1">Seja o primeiro a registrar uma atividade!</p>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => navigate("/run")}
                    className="px-8 py-3 bg-purple-600 hover:bg-purple-700 transition rounded-xl text-sm font-black uppercase tracking-widest text-white"
                  >
                    Iniciar Corrida
                  </motion.button>
                </motion.div>
              ) : (
                <>
                  <AnimatePresence>
                    {activities.map((item, idx) => (
                      <ActivityCard key={item.id} item={item} idx={idx} userUid={user?.uid} onLike={feed.like} />
                    ))}
                  </AnimatePresence>

                  {feed.hasMore ? (
                    <div className="flex justify-center pb-2">
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={feed.loadMore}
                        disabled={feed.loadingMore}
                        className="flex items-center gap-2 px-6 py-3 bg-card border border-border rounded-2xl text-xs font-black text-muted-foreground uppercase tracking-widest disabled:opacity-50 transition-opacity"
                      >
                        {feed.loadingMore
                          ? <><Loader2 size={13} className="animate-spin text-purple-500" /> Carregando...</>
                          : <><ChevronDown size={13} className="text-purple-500" /> Ver mais atividades</>
                        }
                      </motion.button>
                    </div>
                  ) : (
                    <p className="text-center text-[10px] text-muted-foreground/50 uppercase tracking-widest pb-2 font-black">
                      · você chegou ao início do feed ·
                    </p>
                  )}
                </>
              )}
            </section>
          </motion.div>
        )}
      </AnimatePresence>
      <NoticesSheet open={noticesOpen} onClose={() => setNoticesOpen(false)} notices={notices} newLikes={likesAtOpen} />
    </div>
  );
};

export default Feed;
