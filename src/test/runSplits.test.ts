import { describe, expect, it } from "vitest";
import { computeSplits, splitPace } from "@/lib/runSplits";

const s = (elapsedSeconds: number, distanceKm: number) => ({ elapsedSeconds, distanceKm });

describe("computeSplits", () => {
  it("interpola o instante em que cada km fechou e separa o km em andamento", () => {
    const splits = computeSplits([s(0, 0), s(150, 0.5), s(450, 1.5), s(690, 2.3)]);
    expect(splits.map((x) => [x.km, Math.round(x.seconds), x.complete])).toEqual([[1, 300, true], [2, 300, true], [3, 90, false]]);
    expect(splits[2].distanceKm).toBeCloseTo(0.3);
  });

  it("uma amostra que pula vários km fecha todos eles", () => {
    expect(computeSplits([s(0, 0), s(900, 3)]).map((x) => Math.round(x.seconds))).toEqual([300, 300, 300]);
  });

  it("histórico começando no meio: ignora o km incompleto do começo", () => {
    const splits = computeSplits([s(100, 0.4), s(400, 1.4), s(700, 2.4)]);
    expect(splits.map((x) => x.km)).toEqual([2, 3]);
    expect(splits[0].seconds).toBeCloseTo(300);
  });

  it("ignora amostras fora de ordem e aceita vazio", () => {
    expect(computeSplits([s(0, 0), s(150, 0.5), s(140, 0.4), s(300, 1)])).toHaveLength(1);
    expect(computeSplits(undefined)).toEqual([]);
    expect(computeSplits([s(0, 0)])).toEqual([]);
  });
});

describe("splitPace", () => {
  it("formata por km e espera distância mínima", () => {
    expect(splitPace({ km: 1, distanceKm: 0.5, seconds: 158, complete: false })).toBe("5:16");
    expect(splitPace({ km: 1, distanceKm: 1, seconds: 359.7, complete: true })).toBe("6:00");
    expect(splitPace({ km: 1, distanceKm: 0.02, seconds: 9, complete: false })).toBe("-:--");
    expect(splitPace(undefined)).toBe("-:--");
  });
});
