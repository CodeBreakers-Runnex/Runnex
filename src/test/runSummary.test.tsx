import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import RunSummary from "@/pages/app/run/RunSummary";

afterEach(cleanup);

const base = { distanceKm: 5, time: "00:25:00", pace: "5'00\"", calories: 300 };

describe("tela de conclusão de corrida", () => {
  it("mostra os números da corrida, o XP e as RunCoins", () => {
    render(<RunSummary data={{ ...base, xpGained: 600, coinsCredited: 5, totalXp: 600 }} onDone={() => {}} />);
    expect(screen.getByText("Corrida concluída!")).toBeInTheDocument();
    expect(screen.getByText("5.00 km")).toBeInTheDocument();
    expect(screen.getByText("00:25:00")).toBeInTheDocument();
    expect(screen.getByText("+600 XP")).toBeInTheDocument();
    expect(screen.getByText("+5 RunCoins")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Progresso do nível" })).toBeInTheDocument();
  });

  it("sem pet não mostra RunCoins", () => {
    render(<RunSummary data={{ ...base, xpGained: 500, coinsCredited: 0, totalXp: 500 }} onDone={() => {}} />);
    expect(screen.queryByText(/RunCoins/)).toBeNull();
  });

  it("corrida guardada sem internet não promete XP", () => {
    render(<RunSummary data={{ ...base, pending: true }} onDone={() => {}} />);
    expect(screen.getByText(/será enviada quando a internet voltar/)).toBeInTheDocument();
    expect(screen.queryByText(/XP/)).toBeNull();
  });

  it("mostra avisos e chama onDone em Concluir", () => {
    const onDone = vi.fn();
    render(<RunSummary data={{ ...base, notices: ["Tênis X: atenção, 85% do limite de uso atingido."] }} onDone={onDone} />);
    expect(screen.getByText(/85% do limite/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Concluir" }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
