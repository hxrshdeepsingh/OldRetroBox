import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { emulator } from "../../engine";
import {
  DEFAULT_KEYS,
  loadSettings,
  saveSettings,
  type KeyMapping,
} from "../../services/settings";

const labels: Record<keyof KeyMapping, string> = {
  BUTTON_UP: "Move Up",
  BUTTON_DOWN: "Move Down",
  BUTTON_LEFT: "Move Left",
  BUTTON_RIGHT: "Move Right",
  BUTTON_A: "Button A",
  BUTTON_B: "Button B",
  BUTTON_START: "Start",
  BUTTON_SELECT: "Select",
};

const groups = [
  {
    title: "D-PAD",
    description: "Movement controls",
    keys: [
      "BUTTON_UP",
      "BUTTON_DOWN",
      "BUTTON_LEFT",
      "BUTTON_RIGHT",
    ] as (keyof KeyMapping)[],
  },
  {
    title: "ACTION BUTTONS",
    description: "In-game actions",
    keys: ["BUTTON_A", "BUTTON_B"] as (keyof KeyMapping)[],
  },
  {
    title: "SYSTEM",
    description: "Game menu controls",
    keys: ["BUTTON_START", "BUTTON_SELECT"] as (keyof KeyMapping)[],
  },
];

export function SettingsPage() {
  const navigate = useNavigate();

  const [settings, setSettings] = useState(() => loadSettings());
  const [listening, setListening] = useState<keyof KeyMapping | null>(null);
  const [saved, setSaved] = useState(true);

  const { keys, volume } = settings;

  useEffect(() => {
    emulator.setKeyMapping(keys);
    saveSettings(settings);
    setSaved(true);
  }, [settings, keys]);

  useEffect(() => {
    if (!listening) return;

    const activeButton = listening;

    function handleKey(event: KeyboardEvent) {
      event.preventDefault();
      event.stopPropagation();

      // Ignore standalone modifier keys.
      if (["Shift", "Control", "Alt", "Meta"].includes(event.key)) {
        return;
      }

      updateKey(activeButton, event.code);
      setListening(null);
    }

    window.addEventListener("keydown", handleKey);

    return () => {
      window.removeEventListener("keydown", handleKey);
    };
  }, [listening]);

  function updateKey(button: keyof KeyMapping, key: string) {
    setSettings((previous) => ({
      ...previous,
      keys: {
        ...previous.keys,
        [button]: key,
      },
    }));
  }

  function resetKeys() {
    setSettings((previous) => ({
      ...previous,
      keys: { ...DEFAULT_KEYS },
    }));
    setListening(null);
  }

  function resetAll() {
    setSettings({
      keys: { ...DEFAULT_KEYS },
      volume: 100,
    });
    setListening(null);
  }

  function formatKey(code: string) {
    const keyNames: Record<string, string> = {
      ArrowUp: "↑",
      ArrowDown: "↓",
      ArrowLeft: "←",
      ArrowRight: "→",
      Enter: "Enter",
      Space: "Space",
      ControlRight: "Right Ctrl",
      ControlLeft: "Left Ctrl",
      ShiftRight: "Right Shift",
      ShiftLeft: "Left Shift",
      Escape: "Esc",
    };

    return keyNames[code] ?? code.replace("Key", "").replace("Digit", "");
  }

  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    const checkDevice = () => {
      setIsTouchDevice(
        navigator.maxTouchPoints > 0 ||
          window.matchMedia("(pointer: coarse)").matches,
      );
    };

    checkDevice();

    window.addEventListener("resize", checkDevice);

    return () => {
      window.removeEventListener("resize", checkDevice);
    };
  }, []);

  return (
    <main className="min-h-screen bg-base-300 text-base-content">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
        <header className="mb-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/")}
              className="btn btn-circle btn-ghost"
              aria-label="Go back home"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m15 18-6-6 6-6"
                />
              </svg>
            </button>

            <div>
              <h1 className="text-2xl font-black sm:text-3xl">Settings</h1>
              <p className="mt-1 text-xs text-base-content/50 sm:text-sm">
                Customize your gaming experience
              </p>
            </div>
          </div>

          <div className="badge badge-success badge-outline gap-2 py-3">
            <span className="h-2 w-2 rounded-full bg-success" />
            {saved ? "Saved" : "Saving"}
          </div>
        </header>

        {!isTouchDevice && (
          <section className="card border border-base-content/10 bg-base-100 shadow-xl">
            <div className="card-body p-5 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                      <span className="text-xl">⌨️</span>
                    </div>

                    <div>
                      <h2 className="text-lg font-bold">Keyboard Mapping</h2>
                      <p className="text-sm text-base-content/50">
                        Configure your game controls
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  className="btn btn-ghost btn-sm text-primary"
                  onClick={resetKeys}
                >
                  Reset defaults
                </button>
              </div>

              <div className="divider my-2" />

              <div className="space-y-8">
                {groups.map((group) => (
                  <div key={group.title}>
                    <div className="mb-4">
                      <h3 className="text-xs font-bold tracking-widest text-base-content/70">
                        {group.title}
                      </h3>
                      <p className="mt-1 text-xs text-base-content/40">
                        {group.description}
                      </p>
                    </div>

                    <div className="space-y-2">
                      {group.keys.map((button) => (
                        <div
                          key={button}
                          className="flex items-center justify-between gap-3 rounded-xl border border-base-content/10 bg-base-200/50 p-3 sm:px-4"
                        >
                          <span className="text-sm font-medium">
                            {labels[button]}
                          </span>

                          <button
                            onClick={() => setListening(button)}
                            className={`btn min-w-32 ${
                              listening === button
                                ? "btn-primary"
                                : "btn-outline"
                            }`}
                          >
                            {listening === button ? (
                              <>
                                <span className="loading loading-dots loading-xs" />
                                Press a key
                              </>
                            ) : (
                              <kbd className="kbd kbd-sm">
                                {formatKey(keys[button])}
                              </kbd>
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {listening && (
                <div role="status" className="alert alert-info mt-5 text-sm">
                  <span>
                    Press any key to assign it to{" "}
                    <strong>{labels[listening]}</strong>. Press Escape to assign
                    Escape as the key.
                  </span>

                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => setListening(null)}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        <section className="card mt-6 border border-base-content/10 bg-base-100 shadow-xl">
          <div className="card-body p-5 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-secondary/10 text-secondary">
                <span className="text-xl">🔊</span>
              </div>

              <div>
                <h2 className="text-lg font-bold">Audio</h2>
                <p className="text-sm text-base-content/50">
                  Volume preference
                </p>
              </div>
            </div>

            <div className="divider my-2" />

            <div className="flex items-center justify-between">
              <label htmlFor="volume-control" className="text-sm font-medium">
                Master volume
              </label>

              <span className="badge badge-primary badge-lg font-bold">
                {volume}%
              </span>
            </div>

            <input
              id="volume-control"
              type="range"
              min="0"
              max="100"
              value={volume}
              onChange={(event) =>
                setSettings((previous) => ({
                  ...previous,
                  volume: Number(event.target.value),
                }))
              }
              className="range range-primary mt-3"
            />

            <div className="flex justify-between text-xs text-base-content/40">
              <span>Mute</span>
              <span>Maximum</span>
            </div>

            <p className="mt-2 text-xs text-base-content/40">
              Volume is saved as a preference. Audio control will be connected
              when emulator audio support is enabled.
            </p>
          </div>
        </section>

        <div className="mt-8 flex flex-col-reverse justify-between gap-3 sm:flex-row">
          <button className="btn btn-ghost" onClick={resetAll}>
            Reset all settings
          </button>

          <button className="btn btn-primary" onClick={() => navigate("/")}>
            Back to Home
          </button>
        </div>

        <p className="mt-8 text-center text-xs text-base-content/40">
          Your preferences are automatically saved on this device.
        </p>
      </div>
    </main>
  );
}
