import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Calendar, ChevronRight, Loader2, LogOut, Pencil, Settings } from "lucide-react";
import { auth } from "@/config/firebase";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { useProfileData } from "@/hooks/useProfileData";
import { getLevelFromXP } from "@/lib/gamification";
import { getPetSpeciesInfo } from "@/lib/pet";
import ScreenTitle from "@/components/ScreenTitle";
import ProfileHero from "@/components/profile/ProfileHero";
import ProfileProgress from "@/components/profile/ProfileProgress";
import { ProfileAchievements, ProfileRunHistory } from "@/components/profile/ProfileActivity";
import EditProfileModal from "@/components/profile/EditProfileModal";
import SettingsModal from "@/components/profile/SettingsModal";

const HEADER_BUTTON = "w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground active:scale-95 transition-transform";

const Profile = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { theme, changeTheme } = useTheme();
  const { loading, profile, stats, runHistory, refresh, setPrivacy } = useProfileData(user);

  const displayName = user?.displayName || "Corredor";
  const levelInfo = getLevelFromXP(profile?.totalXP || 0);

  const handleLogout = async () => {
    try {
      await auth.signOut();
      toast.success("Logout realizado");
      navigate("/login");
    } catch {
      toast.error("Erro ao fazer logout");
    }
  };

  if (loading) {
    return (
      <div className="app-shell flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-purple-500" size={40} />
        <p className="text-[10px] font-black text-muted-foreground tracking-[0.2em] uppercase">Carregando Perfil...</p>
      </div>
    );
  }

  return (
    <div className="app-shell pb-24 safe-top">
      <header className="bg-card border-b border-border px-6 py-4 flex items-center justify-between sticky top-0 z-40">
        <ScreenTitle title="Perfil" />
        <div className="flex gap-2">
          <button onClick={() => setEditOpen(true)} className={HEADER_BUTTON} aria-label="Editar perfil">
            <Pencil size={18} />
          </button>
          <button onClick={() => setSettingsOpen(true)} className={HEADER_BUTTON} aria-label="Configurações">
            <Settings size={20} />
          </button>
        </div>
      </header>

      {/* Desktop: perfil + progresso à esquerda, histórico à direita, conquistas
          e conta em largura total. No celular a ordem do DOM continua a mesma. */}
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-8 lg:px-6">
        <div>
          <ProfileHero
            displayName={displayName}
            photoURL={profile?.photoURL || user?.photoURL || null}
            levelName={levelInfo.currentLevel}
            location={profile?.location}
            bio={profile?.bio}
            onEdit={() => setEditOpen(true)}
          />

          <section className="px-6 mt-8 lg:px-0">
            <button onClick={() => navigate("/calendario-treinos")} className="flex w-full items-center gap-3 rounded-3xl border border-border bg-card p-4 text-left">
              <Calendar className="text-primary" size={22} /><div className="flex-1"><p className="text-sm font-black">Calendário de treinos</p><p className="mt-1 text-xs text-muted-foreground">Planeje suas corridas e acompanhe sua agenda</p></div><ChevronRight size={18} />
            </button>
          </section>

          <ProfileProgress
            totalKm={stats?.totalKm}
            totalXP={profile?.totalXP}
            weeklyKm={stats?.weeklyTotalKm ?? 0}
            weeklyGoalKm={profile?.weeklyGoalKm ?? 10}
            levelInfo={levelInfo}
            petName={profile?.petName}
            petEmoji={getPetSpeciesInfo(profile?.petSpecies)?.emoji}
            onNavigate={navigate}
            onEditGoal={() => setEditOpen(true)}
          />
        </div>

        <ProfileAchievements stats={stats} profile={profile} onSeeAll={() => navigate("/conquistas")} />

        <ProfileRunHistory runs={runHistory} />

        <section className="px-6 mt-10 pb-6 lg:col-span-2 lg:px-0">
          <h3 className="mb-4 font-display font-black text-sm tracking-tighter">CONTA</h3>
          <button
            onClick={handleLogout}
            className="w-full bg-card border border-border py-4 rounded-xl text-[10px] font-black tracking-widest text-muted-foreground hover:text-red-500 hover:border-red-500/30 transition-all flex items-center justify-center gap-2"
          >
            <LogOut size={16} />
            SAIR DA CONTA
          </button>
        </section>
      </div>

      <EditProfileModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        initialData={{
          bio: profile?.bio || "",
          location: profile?.location || "",
          photoURL: profile?.photoURL || user?.photoURL || "",
          weeklyGoalKm: profile?.weeklyGoalKm ?? 10,
        }}
        onSuccess={refresh}
        user={user}
      />
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={theme}
        onThemeChange={changeTheme}
        user={user}
        onActivitiesDeleted={refresh}
        privateProfile={Boolean(profile?.privateProfile)}
        onPrivacyChange={setPrivacy}
      />
    </div>
  );
};

export default Profile;
