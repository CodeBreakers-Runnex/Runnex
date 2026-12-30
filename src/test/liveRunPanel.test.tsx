import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import LiveRunPanel from "@/components/run/LiveRunPanel";
import RunStatusBanner from "@/components/run/RunStatusBanner";

describe("LiveRunPanel", () => {
  it("mostra as parciais e o ritmo do km atual", () => {
    const onCollapse = vi.fn();
    const samples = [{ elapsedSeconds: 0, distanceKm: 0 }, { elapsedSeconds: 300, distanceKm: 1 }, { elapsedSeconds: 480, distanceKm: 1.5 }];
    render(<LiveRunPanel time="08:00" distance={1.5} seconds={480} samples={samples} onCollapse={onCollapse} />);
    expect(screen.getByText("1,50")).toBeInTheDocument();
    expect(screen.getByText("Ritmo do km 2 (/km)")).toBeInTheDocument();
    expect(screen.getByText("5:00")).toBeInTheDocument();
    expect(screen.getAllByText("6:00")).toHaveLength(2);
    expect(screen.getByText("5:20")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mostrar mapa" }));
    expect(onCollapse).toHaveBeenCalled();
  });
});

describe("RunStatusBanner", () => {
  const base = { isPaused: false, isSimulating: false, hasPosition: true, gpsAccuracy: 8 };
  it.each([
    [base, ""],
    [{ ...base, isPaused: true }, "Pausado"],
    [{ ...base, hasPosition: false, gpsAccuracy: null }, "Buscando sinal de GPS"],
    [{ ...base, gpsAccuracy: 80 }, "Sinal de GPS fraco"],
    [{ ...base, hasPosition: false, gpsAccuracy: null, isSimulating: true }, ""],
  ])("%o", (props, text) => {
    render(<RunStatusBanner {...props} />);
    expect(screen.getByRole("status").textContent?.trim()).toBe(text);
  });
});
