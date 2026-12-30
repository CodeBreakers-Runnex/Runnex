// Notificações do celular (só no app Android), pelo plugin de notificações
// locais do Capacitor: nada passa por servidor, o próprio celular avisa.
import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import type { PlannedNotification } from "@/lib/phoneNotifications";

export const PHONE_NOTIFICATIONS_CHANGED = "runnex:phone-notifications-changed";

const sentKey = (uid: string) => `runnex-phone-notified:${uid}`;
const KEEP_MS = 30 * 24 * 60 * 60 * 1000;

export const phoneNotificationsSupported = () => Capacitor.isNativePlatform();

/** Pede permissão (Android 13+ mostra a janela do sistema). */
export async function requestPhoneNotificationPermission(): Promise<boolean> {
  if (!phoneNotificationsSupported()) return false;
  const current = await LocalNotifications.checkPermissions();
  if (current.display === "granted") return true;
  const asked = await LocalNotifications.requestPermissions();
  return asked.display === "granted";
}

export async function hasPhoneNotificationPermission(): Promise<boolean> {
  if (!phoneNotificationsSupported()) return false;
  return (await LocalNotifications.checkPermissions()).display === "granted";
}

export async function cancelPhoneNotifications(): Promise<void> {
  if (!phoneNotificationsSupported()) return;
  const { notifications } = await LocalNotifications.getPending();
  if (notifications.length) await LocalNotifications.cancel({ notifications: notifications.map(({ id }) => ({ id })) });
}

function readSent(uid: string): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(sentKey(uid)) ?? "{}");
  } catch {
    return {};
  }
}

/**
 * Troca o que está agendado pelo plano novo. Uma situação que já foi
 * avisada (mesma chave, horário já passado) não é avisada de novo.
 */
export async function syncPhoneNotifications(uid: string, plan: PlannedNotification[], now = new Date()): Promise<void> {
  if (!phoneNotificationsSupported()) return;
  const sent = readSent(uid);
  const fresh = plan.filter((item) => !(sent[item.key] && sent[item.key] <= now.getTime()));

  await cancelPhoneNotifications();
  if (fresh.length) {
    await LocalNotifications.schedule({
      notifications: fresh.map((item) => ({
        id: item.id,
        title: item.title,
        body: item.body,
        schedule: { at: item.at, allowWhileIdle: true },
        extra: { to: item.to },
      })),
    });
  }

  for (const item of fresh) sent[item.key] = item.at.getTime();
  for (const [key, when] of Object.entries(sent)) if (now.getTime() - when > KEEP_MS) delete sent[key];
  try {
    localStorage.setItem(sentKey(uid), JSON.stringify(sent));
  } catch {
    // Sem localStorage: no pior caso um aviso se repete.
  }
}
