export const USERNAME_REGEX = /^[a-zA-Z0-9]+$/;
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).+$/;

export type RegisterFieldId = "username" | "email" | "confirmEmail" | "password" | "confirmPassword";

export type RegisterInput = {
  username: string;
  email: string;
  confirmEmail: string;
  password: string;
  confirmPassword: string;
  termsAccepted: boolean;
};

export type RegisterValidation =
  | { kind: "missing"; fields: RegisterFieldId[] }
  | { kind: "error"; message: string }
  | { kind: "ok"; username: string; email: string };

// Valida o formulário de cadastro na mesma ordem em que os avisos aparecem.
export function validateRegistration(input: RegisterInput): RegisterValidation {
  const username = input.username.trim();
  const email = input.email.trim().toLowerCase();
  const confirmEmail = input.confirmEmail.trim().toLowerCase();
  const { password, confirmPassword } = input;

  const values: [RegisterFieldId, string][] = [
    ["username", username],
    ["email", email],
    ["confirmEmail", confirmEmail],
    ["password", password],
    ["confirmPassword", confirmPassword],
  ];
  const missing = values.filter(([, value]) => !value).map(([id]) => id);
  if (missing.length > 0) return { kind: "missing", fields: missing };

  const error = (message: string): RegisterValidation => ({ kind: "error", message });
  if (username.length < 3) return error("O nome de usuário deve ter pelo menos 3 caracteres.");
  if (!USERNAME_REGEX.test(username)) return error("O nome de usuário deve conter apenas letras e números, sem símbolos.");
  if (email !== confirmEmail) return error("Os emails não coincidem.");
  if (password.length < 6) return error("A senha deve ter pelo menos 6 caracteres.");
  if (!PASSWORD_REGEX.test(password)) return error("A senha deve conter pelo menos uma letra e um número.");
  if (password !== confirmPassword) return error("As senhas não coincidem.");
  if (!input.termsAccepted) return error("Voce precisa aceitar os Termos de Uso e a Politica de Privacidade para continuar.");

  return { kind: "ok", username, email };
}
