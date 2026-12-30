import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, RefreshCw, Users } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useGroup } from "@/hooks/useGroup";
import { getBestUserPhotoURL } from "@/lib/user-photo";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";
import { LoadingScreen, StateScreen } from "@/pages/app/group/GroupStateScreens";
import GroupFeedPanel from "@/pages/app/group/GroupFeedPanel";
import GroupChatPanel from "@/pages/app/group/GroupChatPanel";
import GroupOptionsModal from "@/pages/app/group/GroupOptionsModal";
import GroupHeader, { type GroupTab } from "@/pages/app/group/GroupHeader";
import JoinGroupScreen from "@/pages/app/group/JoinGroupScreen";

export default function Group() {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { group, loading, loadError, joining, leaving, isMember, isDemoGroup, codeOpen, codeError, closeCode, loadGroup, join, leave } = useGroup(groupId, user);
  const [mobileTab, setMobileTab] = useState<GroupTab>("feed");
  const [optionsOpen, setOptionsOpen] = useState(false);

  const displayName = user?.displayName || "Corredor";
  const userPhotoURL = getBestUserPhotoURL(user);
  const backToSocial = () => navigate("/social");

  if (!groupId) {
    return (
      <StateScreen
        icon={<AlertTriangle size={30} />}
        title="Grupo não encontrado"
        description="O link acessado não aponta para um grupo válido."
      />
    );
  }

  if (loading) return <LoadingScreen />;

  if (loadError) {
    return (
      <StateScreen
        icon={<AlertTriangle size={30} />}
        title="Erro ao carregar dados"
        description="Não conseguimos carregar as informações desse grupo agora."
        actionLabel="Tentar novamente"
        onAction={loadGroup}
      />
    );
  }

  if (!group) {
    return (
      <StateScreen
        icon={<Users size={30} />}
        title="Grupo não encontrado"
        description="Esse grupo não existe mais ou o link está incorreto."
      />
    );
  }

  if (!isMember) {
    return (
      <JoinGroupScreen
        group={group}
        joining={joining}
        codeOpen={codeOpen}
        codeError={codeError}
        onBack={backToSocial}
        onJoin={() => join()}
        onSubmitCode={(code) => join(code)}
        onCloseCode={closeCode}
      />
    );
  }

  return (
    <div className="app-shell pb-24 safe-top">
      <GroupHeader group={group} mobileTab={mobileTab} onTab={setMobileTab} onBack={backToSocial} onOptions={() => setOptionsOpen(true)} />

      {isDemoGroup ? (
        <div className="px-5 pt-8">
          <div className={cn(GLASS_CARD_CLASS, "p-8 text-center")}>
            <RefreshCw className="mx-auto text-muted-foreground/50" size={30} />
            <p className="mt-4 text-xs font-black uppercase tracking-[0.18em] text-muted-foreground">
              Este é um grupo de demonstração
            </p>
            <p className="mt-2 text-xs text-muted-foreground/70">
              Feed e chat ficam disponíveis em grupos criados de verdade. Crie um grupo para usar essas funções.
            </p>
          </div>
        </div>
      ) : (
        <main className="px-5 pt-5 lg:mx-auto lg:max-w-5xl lg:grid lg:grid-cols-2 lg:gap-5">
          <div className={mobileTab === "feed" ? "block" : "hidden lg:block"}>
            <GroupFeedPanel group={group} authorName={displayName} authorPhoto={userPhotoURL} userUid={user?.uid} />
          </div>
          <div className={mobileTab === "chat" ? "block" : "hidden lg:block"}>
            <GroupChatPanel group={group} senderName={displayName} senderPhoto={userPhotoURL} userUid={user?.uid} />
          </div>
        </main>
      )}

      <GroupOptionsModal
        open={optionsOpen}
        onClose={() => setOptionsOpen(false)}
        group={group}
        onLeave={() => leave(backToSocial)}
        leaving={leaving}
        isCreator={Boolean(user && group.createdBy === user.uid)}
      />
    </div>
  );
}
