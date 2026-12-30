import { describe, expect, it } from "vitest";
import { validateRegistration } from "@/lib/registerValidation";

const valid = {
  username: " corredor1 ",
  email: "A@Example.com",
  confirmEmail: "a@example.com ",
  password: "senha123",
  confirmPassword: "senha123",
  termsAccepted: true,
};

describe("validateRegistration", () => {
  it("normaliza nome e email quando tudo está certo", () => {
    expect(validateRegistration(valid)).toEqual({ kind: "ok", username: "corredor1", email: "a@example.com" });
  });

  it("lista os campos vazios na ordem do formulário", () => {
    expect(validateRegistration({ ...valid, username: "  ", password: "" })).toEqual({ kind: "missing", fields: ["username", "password"] });
  });

  it.each([
    [{ username: "ab" }, "pelo menos 3 caracteres"],
    [{ confirmEmail: "b@example.com" }, "emails não coincidem"],
    [{ password: "abc12", confirmPassword: "abc12" }, "pelo menos 6 caracteres"],
    [{ password: "abcdefg", confirmPassword: "abcdefg" }, "uma letra e um número"],
    [{ confirmPassword: "outra123" }, "senhas não coincidem"],
    [{ termsAccepted: false }, "Termos de Uso"],
  ])("recusa %o", (override, message) => {
    const result = validateRegistration({ ...valid, ...override });
    expect(result.kind).toBe("error");
    expect(result.kind === "error" && result.message).toContain(message);
  });
});
