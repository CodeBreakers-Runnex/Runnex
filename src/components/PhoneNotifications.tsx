// Mantém as notificações do celular em dia: agenda ao abrir o app, ao
// voltar para ele e quando a opção muda; e abre a tela certa no toque.
import { useEffect } from "react";
import { App as CapacitorApp } from "@capacitor/app";
import { LocalNotifications } from "@capacitor/local-notifications";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { loadNoticeData } from "@/hooks/useNotices";
import { planPhoneNotifications } from "@/lib/phoneNotifications";
import { getStoredSettings } from "@/lib/settings";
import {
  PHONE_NOTIFICATIONS_CHANGED,
  cancelPhoneNotifications,
  hasPhoneNotificationPermission,
  phoneNotificationsSupported,
  syncPhoneNotifications,
} from "@/services/phoneNotifications";

export default function PhoneNotifications() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const uid = user?.uid;

  useEffect(() => {
    if (!phoneNotificationsSupported() || !uid) return undefined;
    let alive = true;

    const sync = async () => {
      try {
        const settings = getStoredSettings();
        if (!settings.phoneNotifications || !(await hasPhoneNotificationPermission())) {
          await cancelPhoneNotifications();
          return;
        }
        const data = await loadNoticeData(uid);
        if (!alive) return;
        await syncPhoneNotifications(uid, planPhoneNotifications({ ...data, enabled: settings.notices }));
      } catch (error) {
        console.error("Não foi possível agendar as notificações:", error);
      }
    };

    void sync();
    const resume = CapacitorApp.addListener("resume", () => void sync());
    window.addEventListener(PHONE_NOTIFICATIONS_CHANGED, sync);
    return () => {
      alive = false;
      void resume.then((handle) => handle.remove());
      window.removeEventListener(PHONE_NOTIFICATIONS_CHANGED, sync);
    };
  }, [uid]);

  useEffect(() => {
    if (!phoneNotificationsSupported()) return undefined;
    const tap = LocalNotifications.addListener("localNotificationActionPerformed", ({ notification }) => {
      const to = notification.extra?.to;
      if (typeof to === "string" && to.startsWith("/")) navigate(to);
    });
    return () => void tap.then((handle) => handle.remove());
  }, [navigate]);

  return null;
}
