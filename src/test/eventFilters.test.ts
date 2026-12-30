import { describe, expect, it } from "vitest";
import type { RunningEvent } from "@/services/database";
import { filterEvents, getDistanceKm, pickFeaturedEvent } from "@/lib/eventFilters";

const now = new Date("2026-06-01T12:00:00Z");

const ev = (id: string, date: string, extra: Partial<RunningEvent> = {}) =>
  ({ id, timestamp: new Date(date), category: "5K / 10K", city: "São Paulo", ...extra }) as unknown as RunningEvent;

const base = { enrolledIds: [] as string[], distance: "Todos", radiusKm: 50, coords: null, now };

describe("filterEvents", () => {
  const events = [
    ev("late", "2026-07-10T08:00:00Z"),
    ev("past", "2026-05-01T08:00:00Z"),
    ev("soon", "2026-06-10T08:00:00Z", { category: "21K" }),
  ];

  it("Próximos mostra só eventos futuros, do mais cedo ao mais tarde", () => {
    expect(filterEvents(events, { ...base, tab: "Proximos" }).map((e) => e.id)).toEqual(["soon", "late"]);
  });

  it("Passados mostra só eventos que já aconteceram", () => {
    expect(filterEvents(events, { ...base, tab: "Passados" }).map((e) => e.id)).toEqual(["past"]);
  });

  it("Inscrito mostra só os eventos salvos ainda por vir", () => {
    expect(filterEvents(events, { ...base, tab: "Inscrito", enrolledIds: ["late", "past"] }).map((e) => e.id)).toEqual(["late"]);
  });

  it("filtra pela distância da prova", () => {
    expect(filterEvents(events, { ...base, tab: "Proximos", distance: "21K" }).map((e) => e.id)).toEqual(["soon"]);
  });

  it("Perto respeita o raio e ordena pela proximidade", () => {
    const coords = { lat: -23.55, lng: -46.63 };
    const near = [
      ev("far", "2026-06-05T08:00:00Z", { lat: -22.9, lng: -43.2 }),
      ev("close", "2026-06-20T08:00:00Z", { lat: -23.56, lng: -46.64 }),
      ev("noCoords", "2026-06-06T08:00:00Z"),
    ];
    expect(filterEvents(near, { ...base, tab: "Perto", coords }).map((e) => e.id)).toEqual(["close"]);
    expect(filterEvents(near, { ...base, tab: "Perto", coords, radiusKm: 0 }).map((e) => e.id)).toEqual(["close", "far"]);
  });
});

describe("getDistanceKm", () => {
  it("calcula a distância São Paulo–Rio (~360 km)", () => {
    const km = getDistanceKm({ lat: -23.55, lng: -46.63 }, ev("rio", "2026-06-05", { lat: -22.9, lng: -43.2 }))!;
    expect(km).toBeGreaterThan(340);
    expect(km).toBeLessThan(380);
  });

  it("retorna null quando o evento não tem coordenadas", () => {
    expect(getDistanceKm({ lat: 0, lng: 0 }, ev("x", "2026-06-05"))).toBeNull();
  });
});

describe("pickFeaturedEvent", () => {
  it("destaca o próximo evento futuro, ignorando os que já passaram", () => {
    const list = [ev("past", "2026-05-01"), ev("later", "2026-08-01"), ev("next", "2026-06-15")];
    expect(pickFeaturedEvent(list, now.getTime())?.id).toBe("next");
  });

  it("não destaca nada quando todos já passaram", () => {
    expect(pickFeaturedEvent([ev("past", "2026-05-01")], now.getTime())).toBeUndefined();
  });
});
