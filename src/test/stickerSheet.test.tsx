import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import StickerSheet from "@/components/share/StickerSheet";

const mocks = vi.hoisted(() => ({ render: vi.fn(), share: vi.fn() }));

vi.mock("@/lib/runSticker", async (original) => ({
  ...(await original<typeof import("@/lib/runSticker")>()),
  renderStickerBlob: mocks.render,
}));
vi.mock("@/services/shareSticker", async (original) => ({
  ...(await original<typeof import("@/services/shareSticker")>()),
  shareStickerBlob: mocks.share,
}));

const route = [{ lat: -22.9, lng: -47.06 }, { lat: -22.89, lng: -47.05 }];
const data = { distanceKm: 5.12, durationSeconds: 1620, pace: "5:16", route };

describe("StickerSheet", () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    mocks.render.mockReset().mockResolvedValue(new Blob(["x"], { type: "image/png" }));
    mocks.share.mockReset().mockResolvedValue("shared");
  });

  it("abre fora do cartão, para não ser cortada por ele", () => {
    const { container } = render(<StickerSheet open onClose={() => {}} data={data} />);
    expect(container.contains(screen.getByRole("dialog"))).toBe(false);
  });

  it("compartilha o estilo escolhido", async () => {
    render(<StickerSheet open onClose={() => {}} data={data} />);
    fireEvent.click(screen.getByRole("button", { name: "Trajeto" }));
    fireEvent.click(screen.getByRole("button", { name: "Compartilhar" }));
    await waitFor(() => expect(mocks.share).toHaveBeenCalledTimes(1));
    expect(mocks.render).toHaveBeenCalledWith(expect.objectContaining(data), "trajeto");
  });

  it("parciais aparecem depois de carregar; falha não derruba os outros estilos", async () => {
    const splits = [{ km: 1, distanceKm: 1, seconds: 300, complete: true }];
    const { unmount } = render(<StickerSheet open onClose={() => {}} data={data} loadSplits={() => Promise.resolve(splits)} />);
    expect(await screen.findByRole("button", { name: "Parciais" })).toBeInTheDocument();
    unmount();
    render(<StickerSheet open onClose={() => {}} data={data} loadSplits={() => Promise.reject(new Error("offline"))} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Empilhado" })).toBeInTheDocument());
    expect(screen.queryByRole("button", { name: "Parciais" })).toBeNull();
  });

  it("cidade: exige o texto e lembra o que foi digitado", async () => {
    localStorage.clear();
    render(<StickerSheet open onClose={() => {}} data={data} />);
    fireEvent.click(screen.getByRole("button", { name: "Cidade" }));
    fireEvent.click(screen.getByRole("button", { name: "Compartilhar" }));
    expect(mocks.render).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Cidade"), { target: { value: "Campinas" } });
    fireEvent.click(screen.getByRole("button", { name: "Compartilhar" }));
    await waitFor(() => expect(mocks.render).toHaveBeenCalledWith(expect.objectContaining({ city: "Campinas" }), "cidade"));
    expect(localStorage.getItem("runnex-sticker-city")).toBe("Campinas");
  });

  it("fecha com Esc", () => {
    const onClose = vi.fn();
    render(<StickerSheet open onClose={onClose} data={data} />);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });
});
