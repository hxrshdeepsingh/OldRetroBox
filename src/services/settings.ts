export const DEFAULT_KEYS = {
  BUTTON_UP: "ArrowUp",
  BUTTON_DOWN: "ArrowDown",
  BUTTON_LEFT: "ArrowLeft",
  BUTTON_RIGHT: "ArrowRight",
  BUTTON_A: "KeyX",
  BUTTON_B: "KeyZ",
  BUTTON_START: "Enter",
  BUTTON_SELECT: "ControlRight",
};

export type KeyMapping = typeof DEFAULT_KEYS;

export interface AppSettings {
  keys: KeyMapping;
  volume: number;
}

const STORAGE_KEY = "oldretrobox-settings";

const DEFAULT_SETTINGS: AppSettings = {
  keys: DEFAULT_KEYS,
  volume: 100,
};

export function loadSettings(): AppSettings {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) return DEFAULT_SETTINGS;

    const parsed = JSON.parse(stored) as Partial<AppSettings>;

    return {
      keys: {
        ...DEFAULT_KEYS,
        ...(parsed.keys ?? {}),
      },
      volume:
        typeof parsed.volume === "number"
          ? Math.min(100, Math.max(0, parsed.volume))
          : 100,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error("Unable to save settings:", error);
  }
}
