import { describe, expect, it, vi } from "vitest";
import {
  availableStickerStyles,
  formatStickerDistance,
  formatStickerDuration,
  formatStickerPace,
  parseClock,
  projectRoute,
  stickerSplits,
  type StickerData,
} from "@/lib/runSticker";
import { formatPace } from "@/services/activitiesApi";
import { stickerFileName } from "@/services/shareSticker";

const route = [
  { lat: -22.9, lng: -47.06 },
  { lat: -22.9, lng: -47.059 },
  { lat: -22.899, lng: -47.058 },
  { lat: -22.898, lng: -47.058 },
];

const base: StickerData = { distanceKm: 5.123, durationSeconds: 1620, pace: "5:16" };

// O activitiesApi importa o Firebase, que a CI não tem como iniciar.
vi.mock("@/config/firebase", () => ({ auth: { currentUser: null }, db: {} }));

describe("formatação do adesivo", () => {
  it("distância com vírgula e duas casas, em km ou milhas", () => {
    expect(formatStickerDistance(5.123)).toEqual({ value: "5,12", unit: "km" });
    expect(formatStickerDistance(10, "mi")).toEqual({ value: "6,21", unit: "mi" });
    expect(formatStickerDistance(Number.NaN).value).toBe("0,00");
  });

  it("duração: segundos, minutos e horas", () => {
    expect(formatStickerDuration(37)).toBe("37s");
    expect(formatStickerDuration(833)).toBe("13m 53s");
    expect(formatStickerDuration(5100)).toBe("1h 25m");
    expect(formatStickerDuration(-5)).toBe("0s");
  });

  it("lê relógio mm:ss, hh:mm:ss e ritmo com sufixo", () => {
    expect(parseClock("5:17")).toBe(317);
    expect(parseClock("1:02:03")).toBe(3723);
    expect(parseClock("5:17/km")).toBe(317);
    expect(parseClock("--")).toBeNull();
    expect(parseClock(undefined)).toBeNull();
  });

  it("lê o ritmo no formato que o app grava", () => {
    expect(formatStickerPace(formatPace(1620, 5.12))).toEqual({ value: "5:16", unit: "/km" });
    expect(formatStickerPace("0'00\"")).toEqual({ value: "--:--", unit: "/km" });
  });

  it("ritmo: km mantém, milha converte, inválido vira --:--", () => {
    expect(formatStickerPace("5:00")).toEqual({ value: "5:00", unit: "/km" });
    expect(formatStickerPace("5:00", "mi")).toEqual({ value: "8:03", unit: "/mi" });
    expect(formatStickerPace("lixo")).toEqual({ value: "--:--", unit: "/km" });
  });
});

describe("projeção do trajeto", () => {
  it("devolve pontos dentro da caixa e centraliza", () => {
    const points = projectRoute(route, 400, 300);
    expect(points.length).toBe(4);
    for (const p of points) {
      expect(p.x).toBeGreaterThanOrEqual(-0.001);
      expect(p.x).toBeLessThanOrEqual(400.001);
      expect(p.y).toBeGreaterThanOrEqual(-0.001);
      expect(p.y).toBeLessThanOrEqual(300.001);
    }
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    // Encosta em pelo menos um dos lados e fica centralizado no outro.
    const fitsWidth = Math.abs(Math.min(...xs)) < 0.001 && Math.abs(Math.max(...xs) - 400) < 0.001;
    const fitsHeight = Math.abs(Math.min(...ys)) < 0.001 && Math.abs(Math.max(...ys) - 300) < 0.001;
    expect(fitsWidth || fitsHeight).toBe(true);
  });

  it("norte fica em cima (y menor para latitude maior)", () => {
    const [south, , , north] = projectRoute(route, 400, 300);
    expect(north.y).toBeLessThan(south.y);
  });

  it("sem trajeto desenhável: vazio", () => {
    expect(projectRoute(null, 100, 100)).toEqual([]);
    expect(projectRoute([route[0]], 100, 100)).toEqual([]);
    expect(projectRoute([route[0], { ...route[0] }], 100, 100)).toEqual([]);
    expect(projectRoute([route[0], { lat: Number.NaN, lng: 0 }], 100, 100)).toEqual([]);
  });

  it("limita a quantidade de pontos mas mantém o último", () => {
    // Reta de ~1 km de oeste para leste, 5001 pontos (não divide por 13).
    const line = Array.from({ length: 5001 }, (_, i) => ({ lat: -22.9, lng: -47.06 + i * 0.000002 }));
    const points = projectRoute(line, 400, 300);
    expect(points.length).toBeLessThanOrEqual(400);
    expect(points[0].x).toBeCloseTo(0, 1);
    expect(points[points.length - 1].x).toBeCloseTo(400, 1);
  });

  it("trajeto muito curto (1 metro) não é desenhado", () => {
    expect(projectRoute([route[0], { lat: route[0].lat + 0.00001, lng: route[0].lng }], 100, 100)).toEqual([]);
  });
});

describe("estilos disponíveis", () => {
  it("sem trajeto nem data: só os modelos que não dependem deles", () => {
    expect(availableStickerStyles(base).map((s) => s.id)).toEqual(["placar", "medalha", "pista", "velocidade", "painel", "fita", "cidade"]);
  });

  it("com trajeto liberam trajeto e linha; com data libera hora", () => {
    const ids = availableStickerStyles({ ...base, route, date: new Date(2026, 8, 1, 18, 9) }).map((s) => s.id);
    expect(ids).toEqual(["placar", "trajeto", "faixa", "peitoral", "medalha", "pista", "velocidade", "relogio", "painel", "fita", "cidade"]);
  });

  it("data inválida não libera o estilo hora", () => {
    const ids = availableStickerStyles({ ...base, date: new Date("x") }).map((s) => s.id);
    expect(ids).not.toContain("hora");
  });
});

describe("parciais no adesivo", () => {
  const full = (n: number) => Array.from({ length: n }, (_, i) => ({ km: i + 1, distanceKm: 1, seconds: 300, complete: true }));

  it("só km completos liberam o estilo", () => {
    expect(stickerSplits({ ...base, splits: [{ km: 1, distanceKm: 0.6, seconds: 200, complete: false }] })).toEqual([]);
    expect(availableStickerStyles({ ...base, splits: full(2) }).map((s) => s.id)).toContain("parciais");
  });

  it("maratona agrupa os km para caber", () => {
    const rows = stickerSplits({ ...base, splits: full(42) });
    expect(rows).toHaveLength(11);
    expect(rows[0]).toMatchObject({ label: "1-4", pace: "5:00" });
    expect(rows[10].label).toBe("41-42");
  });
});

describe("nome do arquivo", () => {
  it("carimba data e hora", () => {
    expect(stickerFileName(new Date(2026, 8, 1, 18, 9, 5))).toBe("runnex-adesivo-20260901-180905.png");
  });
});
