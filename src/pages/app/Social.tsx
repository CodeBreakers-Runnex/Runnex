import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Calendar, Rss, Trophy, Users } from "lucide-react";
import Feed from "@/pages/app/Feed";
import Events from "@/pages/app/Events";
import { useAuth } from "@/hooks/useAuth";
import { useRanking } from "@/hooks/useRanking";
import { useSocialGroups } from "@/hooks/useSocialGroups";
import SafeAvatar from "@/components/SafeAvatar";
import { getBestUserPhotoURL } from "@/lib/user-photo";
import ScreenTitle from "@/components/ScreenTitle";
import LeaderboardTab from "@/components/social/LeaderboardTab";
import GroupsTab from "@/components/social/GroupsTab";
import GroupCreateModal from "@/components/social/GroupCreateModal";
import { JoinCodeModal, ShowCodeModal } from "@/pages/app/group/GroupCodeModals";

type SocialTab = "feed" | "leaderboard" | "groups" | "events";

const socialTabs: Array<{ id: SocialTab; label: string; icon: typeof Rss }> = [
  { id: "feed", label: "Feed", icon: Rss },
  { id: "leaderboard", label: "Ranking", icon: Trophy },
  { id: "groups", label: "Grupos", icon: Users },
  { id: "events", label: "Eventos", icon: Calendar },
];

export default function Social() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<SocialTab>("feed");
  const [createOpen, setCreateOpen] = useState(false);
  const openGroup = (groupId: string) => navigate(`/grupo/${groupId}`);

  const ranking = useRanking(activeTab === "leaderboard", user?.uid);
  const groups = useSocialGroups(activeTab === "groups", user, openGroup);

  const displayName = user?.displayName || "Corredor";
  const userPhotoURL = getBestUserPhotoURL(user);

  return (
    <div className="app-shell pb-28 safe-top">
      <header className="bg-card border-b border-border sticky top-0 z-50 px-5 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <SafeAvatar src={userPhotoURL} name={displayName} alt="Perfil" className="h-11 w-11 rounded-full border border-purple-500/30 bg-card" />
            <ScreenTitle title="Social" />
          </div>

          <div className="rounded-full border border-purple-500/20 bg-purple-500/10 px-3 py-2 text-right">
            <p className="text-[8px] font-black uppercase tracking-[0.2em] text-purple-300">Ranking</p>
            <p className="text-xs font-black">{ranking.userPosition ? `#${ranking.userPosition}` : "--"}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-2">
          {socialTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex flex-col items-center gap-1 rounded-2xl px-2 py-3 text-[9px] font-black uppercase transition ${
                activeTab === tab.id ? "bg-purple-600 text-white" : "bg-card border border-border text-muted-foreground"
              }`}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <AnimatePresence mode="wait">
        <motion.main
          key={activeTab}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22 }}
          className="px-5 pt-6"
        >
          {activeTab === "feed" && <Feed embedded />}
          {activeTab === "leaderboard" && (
            <LeaderboardTab
              ranking={ranking.ranking}
              loading={ranking.loading}
              canLoadMore={ranking.canLoadMore}
              onLoadMore={ranking.loadMore}
              userUid={user?.uid}
            />
          )}
          {activeTab === "groups" && (
            <GroupsTab
              groups={groups.groups}
              loading={groups.loading}
              joinedGroups={groups.joinedGroups}
              selectedGroupId={groups.selectedGroupId}
              selectedGroup={groups.selectedGroup}
              groupFeed={groups.groupFeed}
              groupLeaderboard={groups.groupLeaderboard}
              detailsLoading={groups.detailsLoading}
              joiningGroupId={groups.joiningGroupId}
              userUid={user?.uid}
              onSelect={groups.selectGroup}
              onCreate={() => setCreateOpen(true)}
              onJoin={groups.join}
              onLeave={groups.leave}
              onOpen={openGroup}
            />
          )}
          {activeTab === "events" && <Events embedded />}
        </motion.main>
      </AnimatePresence>

      <JoinCodeModal
        open={groups.codeGroup !== null}
        onClose={groups.closeCodeRequest}
        onSubmit={(code) => groups.codeGroup && groups.join(groups.codeGroup, code)}
        submitting={groups.joiningGroupId !== null}
        error={groups.codeError}
        groupName={groups.codeGroup?.name ?? ""}
      />
      <ShowCodeModal
        open={groups.createdCode !== null}
        onClose={groups.closeCreatedCode}
        code={groups.createdCode?.code ?? null}
        groupName={groups.createdCode?.groupName ?? ""}
      />
      <GroupCreateModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={(form, avatarFile) => groups.create(form, avatarFile, displayName, () => setCreateOpen(false))}
        creating={groups.creating}
        canCreatePrivate={groups.isVip}
      />
    </div>
  );
}
