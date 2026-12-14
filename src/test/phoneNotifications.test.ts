import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const plugin = vi.hoisted(() => ({
  native: true,
  pending: [] as { id: number }[],
  schedule: vi.fn(),
  cancel: vi.fn(),
  getPending: vi.fn(),
  checkPermissions: vi.fn(),
  requestPermissions: vi.fn(),
}));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => plugin.native } }));
vi.mock("@capacitor/local-notifications", () => ({
  LocalNotifications: {
    schedule: plugin.schedule,
    cancel: plugin.cancel,
    getPending: plugin.getPending,
    checkPermissions: plugin.checkPermissions,
    requestPermissions: plugin.requestPermissions,
  },
}));

import { notificationId, planPhoneNotifications } from "@/lib/phoneNotifications";
import { PAUSE_DAYS, type NoticeInput } from "@/lib/notices";
import { defaultSettings } from "@/lib/settings";
import { requestPhoneNotificationPermission, syncPhoneNotifications } from "@/services/phoneNotifications";

const DAY = 24 * 60 * 60 * 1000;
// Quinta-feira, 17/12/2026, 10h (hora local).
const NOW = new Date(2026, 11, 17, 10, 0);

const input = (over: Partial<NoticeInput> = {}): NoticeInput => ({
  now: NOW,
  shoes: [],
  weeklyGoalKm: null,
  weeklyKm: null,
  lastRunAt: NOW.getTime() - DAY,
  workouts: [],
  enabled: { ...defaultSettings.notices },
  ...over,
});

beforeEach(() => {
  plugin.native = true;
  plugin.pending = [];
  plugin.getPending.mockImplementation(async () => ({ notifications: plugin.pending }));
});
afterEach(() => { vi.clearAllMocks(); localStorage.clear(); });

describe("quando avisar no celular", () => {
  it("treino: 1 hora antes do horário, ou às 8h sem horário; passado não", () => {
    const plan = planPhoneNotifications(input({ workouts: [
      { id: 1, title: "Intervalado", plannedDate: "2026-12-17", plannedTime: "18:30:00", status: "planned" },
      { id: 2, title: "Longão", plannedDate: "2026-12-18", plannedTime: null, status: "planned" },
      { id: 3, title: "Cedo demais", plannedDate: "2026-12-17", plannedTime: "07:00:00", status: "planned" },
    ] }));
    const workouts = plan.filter((p) => p.key.startsWith("treino"));
    expect(workouts.map((p) => [p.title, p.at.getHours(), p.at.getDate()])).toEqual([
      ["Treino às 18:30", 17, 17],
      ["Treino hoje", 8, 18],
    ]);
  });

  it("tênis às 9h do próximo dia e meta às 18h de hoje", () => {
    const plan = planPhoneNotifications(input({
      shoes: [{ id: "7", name: "Pegasus", status: "attention", usagePercent: 82 }],
      weeklyGoalKm: 20,
      weeklyKm: 4,
    }));
    const byKey = Object.fromEntries(plan.map((p) => [p.key, p.at]));
    expect(byKey["tenis-7-atencao"]).toEqual(new Date(2026, 11, 18, 9));
    expect(byKey["meta-2026-12-17"]).toEqual(new Date(2026, 11, 17, 18));
  });

  it("pausa: no dia em que completa 14 dias sem correr, às 9h", () => {
    const lastRunAt = new Date(2026, 11, 10, 19).getTime();
    const [pause] = planPhoneNotifications(input({ lastRunAt }));
    expect(pause.key).toBe(`pausa-${lastRunAt}`);
    expect(pause.at).toEqual(new Date(2026, 11, 10 + PAUSE_DAYS, 9));
    expect(pause.body).toContain("considere uma avaliação");
  });

  it("tipo desligado não é agendado e ids são estáveis", () => {
    expect(planPhoneNotifications(input({ enabled: { ...defaultSettings.notices, pausa: false } }))).toEqual([]);
    expect(notificationId("pausa-1")).toBe(notificationId("pausa-1"));
    expect(notificationId("pausa-1")).not.toBe(notificationId("pausa-2"));
    expect(notificationId("x")).toBeGreaterThan(0);
  });
});

describe("agendamento no aparelho", () => {
  const item = (key: string, at: Date) => ({ key, id: notificationId(key), title: "T", body: "B", at, to: "/tenis" });

  it("troca o que estava agendado pelo plano novo", async () => {
    plugin.pending = [{ id: 99 }];
    await syncPhoneNotifications("ana", [item("tenis-7-atencao", new Date(2026, 11, 18, 9))], NOW);
    expect(plugin.cancel).toHaveBeenCalledWith({ notifications: [{ id: 99 }] });
    expect(plugin.schedule).toHaveBeenCalledWith({ notifications: [expect.objectContaining({ id: notificationId("tenis-7-atencao"), extra: { to: "/tenis" } })] });
  });

  it("não repete um aviso que já tocou", async () => {
    const plan = [item("tenis-7-atencao", new Date(2026, 11, 18, 9))];
    await syncPhoneNotifications("ana", plan, NOW);
    plugin.schedule.mockClear();
    // Dois dias depois o tênis continua em atenção: o aviso já foi dado.
    await syncPhoneNotifications("ana", plan, new Date(2026, 11, 19, 10));
    expect(plugin.schedule).not.toHaveBeenCalled();
  });

  it("fora do app Android não faz nada", async () => {
    plugin.native = false;
    await syncPhoneNotifications("ana", [item("x", new Date(2026, 11, 18))], NOW);
    expect(plugin.schedule).not.toHaveBeenCalled();
    expect(await requestPhoneNotificationPermission()).toBe(false);
  });

  it("pede permissão só quando ainda não tem", async () => {
    plugin.checkPermissions.mockResolvedValue({ display: "prompt" });
    plugin.requestPermissions.mockResolvedValue({ display: "denied" });
    expect(await requestPhoneNotificationPermission()).toBe(false);
    plugin.checkPermissions.mockResolvedValue({ display: "granted" });
    expect(await requestPhoneNotificationPermission()).toBe(true);
    expect(plugin.requestPermissions).toHaveBeenCalledTimes(1);
  });
});
