import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { uid: "ana", displayName: "Ana" } }) }));
// O Coach importa o apiClient, que abriria o Firebase de verdade (a CI não tem as chaves).
vi.mock("@/config/firebase", () => ({ auth: { currentUser: null }, db: {} }));
vi.mock("@/services/chatbotApi", () => ({ sendChatbotMessage: vi.fn() }));

import HelpButton from "@/components/help/HelpButton";
import Coach from "@/pages/app/Coach";
import { HELP_TOPICS } from "@/lib/helpTopics";

// jsdom não tem scrollIntoView, que o chat usa para descer até a última mensagem.
beforeAll(() => { Element.prototype.scrollIntoView = vi.fn(); });
afterEach(() => { cleanup(); localStorage.clear(); });

const app = () => render(
  <MemoryRouter initialEntries={["/tenis"]}>
    <Routes>
      <Route path="/tenis" element={<HelpButton topic="tenis" />} />
      <Route path="/treinador" element={<Coach />} />
    </Routes>
  </MemoryRouter>,
);

describe("botão de ajuda", () => {
  it("abre a explicação do tema e fecha", async () => {
    app();
    fireEvent.click(screen.getByRole("button", { name: "Ajuda: Desgaste do tênis" }));
    expect(screen.getByRole("dialog", { name: "Desgaste do tênis" })).toHaveTextContent("80% do limite");
    fireEvent.click(screen.getByRole("button", { name: "Fechar ajuda" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("leva ao treinador com a dúvida escrita, sem enviar", () => {
    app();
    fireEvent.click(screen.getByRole("button", { name: "Ajuda: Desgaste do tênis" }));
    fireEvent.click(screen.getByRole("button", { name: /Perguntar ao treinador/ }));
    expect(screen.getByRole("textbox", { name: "Mensagem para o treinador" })).toHaveValue(HELP_TOPICS.tenis.question);
  });

  it("todo tema tem título, explicação e pergunta", () => {
    for (const topic of Object.values(HELP_TOPICS)) {
      expect(topic.title && topic.text && topic.question.endsWith("?")).toBeTruthy();
    }
  });
});
