import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Loader2, LogOut, Pencil, Settings } from "lucide-react";
import { auth } from "@/config/firebase";
import { useAuth } from "@/hooks/useAuth";
import { useProfileData } from "@/hooks/useProfileData";
import { useTheme } from "@/hooks/useTheme";
import { getLevelFromXP } from "@/lib/gamification";
import ScreenTitle from "@/components/ScreenTitle";
import SettingsModal from "@/pages/app/profile/SettingsModal";
import EditProfileModal from "@/pages/app/profile/EditProfileModal";
import VipCard from "@/pages/app/profile/VipCard";
import ProfileHero from "@/pages/app/profile/ProfileHero";
import ProfileProgress from "@/pages/app/profile/ProfileProgress";
import { ProfileAchievements, ProfileRunHistory } from "@/pages/app/profile/ProfileActivity";

/* ===================== PROFILE PAGE ===================== */
const Profile = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { loading, loadError, profile, stats, runHistory, refresh, retry, setPrivacy, setVip } = useProfileData(user);
  const { theme, changeTheme } = useTheme();
  const [editOpen, setEditOpen] = useState(false);
  // O sino abre direto as configurações (?configuracoes=avisos).
  const [searchParams, setSearchParams] = useSearchParams();
  const [settingsOpen, setSettingsOpenState] = useState(() => searchParams.has("configuracoes"));
  const setSettingsOpen = (open: boolean) => {
    setSettingsOpenState(open);
    if (!open && searchParams.has("configuracoes")) setSearchParams({}, { replace: true });
  };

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

  if (loadError) {
    return (
      <div className="app-shell flex flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-sm font-black">Não foi possível carregar seu perfil.</p>
        <p className="text-xs text-muted-foreground">Confira sua conexão e tente de novo.</p>
        <button
          onClick={retry}
          className="rounded-xl bg-purple-600 px-6 py-3 text-xs font-black uppercase tracking-widest text-white"
        >
          Tentar de novo
        </button>
      </div>
    );
  }

  return (
    <div className="app-shell pb-24 safe-top">
      {/* Header */}
      <header className="bg-card border-b border-border px-6 py-4 flex items-center justify-between sticky top-0 z-40">
        <ScreenTitle title="Perfil" />
        <div className="flex gap-2">
            <button
                onClick={() => setEditOpen(true)}
                className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground active:scale-95 transition-transform"
                aria-label="Editar perfil"
            >
                <Pencil size={18} />
            </button>
            <button
              onClick={() => setSettingsOpen(true)}
              className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground active:scale-95 transition-transform"
              aria-label="Configurações"
            >
                <Settings size={20} />
            </button>
        </div>
      </header>

      {/* Desktop: perfil + progresso à esquerda, histórico à direita, conquistas
          e conta em largura total. No celular a ordem do DOM continua a mesma. */}
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-8 lg:px-6">
      <div>
      <ProfileHero
        profile={profile}
        displayName={displayName}
        fallbackPhotoURL={user?.photoURL}
        levelName={levelInfo.currentLevel}
        onEditPhoto={() => setEditOpen(true)}
      />

      {user && (
        <VipCard
          userId={user.uid}
          isVip={Boolean(profile?.isVip)}
          onChange={setVip}
        />
      )}

      <ProfileProgress profile={profile} stats={stats} onNavigate={navigate} onAdjustGoal={() => setEditOpen(true)} />

      </div>

      <ProfileAchievements profile={profile} stats={stats} onSeeAll={() => navigate("/conquistas")} />

      <ProfileRunHistory runHistory={runHistory} />

      {/* Conta */}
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
