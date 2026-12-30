import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import NoticesSheet from "@/components/notices/NoticesSheet";
import { buildNotices, PAUSE_DAYS, type NoticeInput } from "@/lib/notices";
import { defaultSettings, getStoredSettings, updateStoredSettings } from "@/lib/settings";

const navigate = vi.fn();
vi.mock("react-router-dom", async () => ({ ...(await vi.importActual("react-router-dom")), useNavigate: () => navigate }));

afterEach(() => { cleanup(); localStorage.clear(); navigate.mockReset(); });

// Quinta-feira, 17/12/2026, 10h (hora local).
const THURSDAY = new Date(2026, 11, 17, 10, 0);
const DAY = 24 * 60 * 60 * 1000;

const input = (over: Partial<NoticeInput> = {}): NoticeInput => ({
  now: THURSDAY,
  shoes: [],
  weeklyGoalKm: null,
  weeklyKm: null,
  lastRunAt: THURSDAY.getTime() - DAY,
  workouts: [],
  enabled: { ...defaultSettings.notices },
  ...over,
});

const types = (over: Partial<NoticeInput>) => buildNotices(input(over)).map((n) => n.type);

describe("regras dos avisos", () => {
  it("sem nada pendente, não há aviso", () => {
    expect(buildNotices(input())).toEqual([]);
  });

  it("tênis com 80% avisa e tênis gasto pede troca", () => {
    const notices = buildNotices(input({ shoes: [
      { id: "1", name: "Pegasus", status: "attention", usagePercent: 84.6 },
      { id: "2", name: "Velho", status: "worn", usagePercent: 100 },
      { id: "3", name: "Novo", status: "good", usagePercent: 10 },
    ] }));
    expect(notices.map((n) => n.text)).toEqual(["Pegasus já usou 85% do limite de km.", "Velho chegou ao limite de uso."]);
    expect(notices.every((n) => n.to === "/tenis")).toBe(true);
  });

  it("treino planejado para hoje ou amanhã aparece; feito ou depois, não", () => {
    const notices = buildNotices(input({ workouts: [
      { id: 1, title: "Intervalado", plannedDate: "2026-12-17", plannedTime: "07:30:00", status: "planned" },
      { id: 2, title: "Longão", plannedDate: "2026-12-18", plannedTime: null, status: "planned" },
      { id: 3, title: "Feito", plannedDate: "2026-12-17", plannedTime: null, status: "completed" },
      { id: 4, title: "Depois", plannedDate: "2026-12-20", plannedTime: null, status: "planned" },
    ] }));
    expect(notices.map((n) => `${n.title}: ${n.text}`)).toEqual(["Treino hoje: Intervalado às 07:30.", "Treino amanhã: Longão."]);
  });

  it("meta em risco só da quinta em diante e abaixo da metade", () => {
    expect(types({ weeklyGoalKm: 20, weeklyKm: 5 })).toEqual(["meta"]);
    expect(types({ weeklyGoalKm: 20, weeklyKm: 12 })).toEqual([]);
    expect(types({ weeklyGoalKm: 20, weeklyKm: 5, now: new Date(2026, 11, 15, 10) })).toEqual([]); // terça
    expect(types({ weeklyGoalKm: 0, weeklyKm: 0 })).toEqual([]);
  });

  it("pausa longa sugere voltar com calma, sem diagnóstico", () => {
    const [notice] = buildNotices(input({ lastRunAt: THURSDAY.getTime() - PAUSE_DAYS * DAY }));
    expect(notice.title).toBe(`Faz ${PAUSE_DAYS} dias que você não corre`);
    expect(notice.text).toContain("considere uma avaliação");
    expect(types({ lastRunAt: THURSDAY.getTime() - (PAUSE_DAYS - 1) * DAY })).toEqual([]);
    expect(types({ lastRunAt: null })).toEqual([]);
  });

  it("aviso desligado nas configurações não aparece", () => {
    expect(types({ weeklyGoalKm: 20, weeklyKm: 5, enabled: { ...defaultSettings.notices, meta: false } })).toEqual([]);
  });
});

describe("preferências", () => {
  it("todos os avisos começam ligados, inclusive em configurações antigas", () => {
    localStorage.setItem("veloxy-settings", JSON.stringify({ units: "mi" }));
    expect(getStoredSettings().notices).toEqual({ tenis: true, meta: true, treino: true, pausa: true });
    updateStoredSettings("notices", { ...getStoredSettings().notices, pausa: false });
    expect(getStoredSettings()).toMatchObject({ units: "mi", notices: { pausa: false, tenis: true } });
  });
});

describe("lista do sino", () => {
  const sheet = (props: Partial<Parameters<typeof NoticesSheet>[0]> = {}) => render(
    <MemoryRouter><NoticesSheet open onClose={() => {}} notices={[]} newLikes={false} {...props} /></MemoryRouter>,
  );

  it("sem avisos mostra a mensagem vazia", () => {
    sheet();
    expect(screen.getByText(/Nenhum aviso por agora/)).toBeInTheDocument();
  });

  it("aviso leva à tela certa e curtidas novas aparecem", () => {
    const onClose = vi.fn();
    sheet({ onClose, newLikes: true, notices: buildNotices(input({ shoes: [{ id: "1", name: "Pegasus", status: "worn", usagePercent: 100 }] })) });
    expect(screen.getByText("Curtidas novas")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Hora de trocar o tênis/ }));
    expect(onClose).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith("/tenis");
  });

  it("atalho abre as configurações de avisos", () => {
    sheet();
    fireEvent.click(screen.getByRole("button", { name: /Escolher quais avisos/ }));
    expect(navigate).toHaveBeenCalledWith("/profile?configuracoes=avisos");
  });
});
