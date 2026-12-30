import { describe, expect, it } from "vitest";
import { addAltitude, breakElevation, elevationGain, newElevation, type ElevationState } from "@/lib/elevation";

const feed = (values: number[], state: ElevationState = newElevation()) => values.reduce((acc, value) => addAltitude(acc, value, 5), state);
const ramp = (from: number, to: number, n: number) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));

describe("ganho de elevação", () => {
  it("terreno plano com ruído de GPS dá zero", () => {
    expect(elevationGain(feed(Array.from({ length: 600 }, (_, i) => 650 + (i % 2 ? 4 : -4))))).toBe(0);
  });

  it("subida de 50 m conta perto de 50; descida não conta", () => {
    const up = feed([...ramp(600, 650, 200), ...Array(40).fill(650)]);
    expect(elevationGain(up)).toBeGreaterThanOrEqual(45);
    expect(elevationGain(up)).toBeLessThanOrEqual(50);
    expect(elevationGain(feed(ramp(650, 600, 200), up))).toBe(elevationGain(up));
  });

  it("mudança de altitude durante a pausa não conta", () => {
    const before = feed(Array(30).fill(600));
    expect(elevationGain(feed(Array(30).fill(700), breakElevation(before)))).toBe(0);
  });

  it("ignora leitura ausente ou imprecisa e exige leituras suficientes", () => {
    const state = newElevation();
    expect(addAltitude(state, null)).toBe(state);
    expect(addAltitude(state, 600, 45)).toBe(state);
    expect(elevationGain(feed([600, 650]))).toBeNull();
  });
});
