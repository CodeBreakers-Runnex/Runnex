export const km = (value: number) =>
  value.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

export const shoeErrorMessage = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Não foi possível carregar seus tênis.";
