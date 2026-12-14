export type DistanceUnit = "km" | "mi";

/** Tipos de aviso do sino; cada um pode ser desligado nas configurações. */
export type NoticeType = "tenis" | "meta" | "treino" | "pausa";

export type SettingsState = {
  privateProfile: boolean;
  units: DistanceUnit;
  notices: Record<NoticeType, boolean>;
  /** Mandar os avisos como notificação do celular (só no app Android). */
  phoneNotifications: boolean;
};

const SETTINGS_STORAGE_KEY = "veloxy-settings";

export const defaultSettings: SettingsState = {
  privateProfile: false,
  units: "km",
  notices: { tenis: true, meta: true, treino: true, pausa: true },
  phoneNotifications: false,
};

// Unico dono da chave "veloxy-settings" no localStorage — antes Home.tsx e
// Profile.tsx liam/escreviam essa chave cada um com sua propria logica de
// merge/try-catch, o que arriscava as duas telas divergirem sobre o formato.
export function getStoredSettings(): SettingsState {
  try {
    const stored = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!stored) return defaultSettings;
    const parsed = JSON.parse(stored);
    // Merge do objeto de avisos também: um tipo novo nasce ligado.
    return { ...defaultSettings, ...parsed, notices: { ...defaultSettings.notices, ...parsed.notices } };
  } catch {
    return defaultSettings;
  }
}

export function updateStoredSettings<K extends keyof SettingsState>(
  key: K,
  value: SettingsState[K],
): SettingsState {
  const next = { ...getStoredSettings(), [key]: value };

  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // localStorage indisponivel: a preferencia so vale para esta sessao
  }

  return next;
}
