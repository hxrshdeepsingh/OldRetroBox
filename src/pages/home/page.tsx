import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { emulator } from "../../engine";

export function HomePage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadGame(file?: File) {
    if (!file) return;

    setError("");

    if (!file.name.toLowerCase().endsWith(".nes")) {
      setError("Please select a valid NES ROM file.");
      return;
    }

    try {
      setLoading(true);
      await emulator.loadROM(file);
      navigate("/screen");
    } catch (err) {
      setError("Unable to load this ROM. Please try another file.");
    } finally {
      setLoading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  return (
    <main className="min-h-screen overflow-hidden bg-base-300 text-base-content">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-secondary/10 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl flex-col px-5 py-6 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary text-primary-content shadow-lg shadow-primary/20">
              <span className="text-xl font-black">O</span>
            </div>

            <div>
              <h1 className="text-lg font-black tracking-wide">
                OLD<span className="text-primary">RETRO</span>BOX
              </h1>
              <p className="text-xs tracking-widest text-base-content/50">
                YOUR RETRO GAME SPACE
              </p>
            </div>
          </div>

          <button
            className="btn btn-ghost btn-square"
            onClick={() => navigate("/settings")}
            aria-label="Open settings"
            title="Settings"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10.3 3.8c.2-1 1.6-1 1.8 0l.2 1.1a7.4 7.4 0 0 1 1.7.7l1-.6c.9-.5 1.9.5 1.4 1.4l-.6 1a7.4 7.4 0 0 1 .7 1.7l1.1.2c1 .2 1 1.6 0 1.8l-1.1.2a7.4 7.4 0 0 1-.7 1.7l.6 1c.5.9-.5 1.9-1.4 1.4l-1-.6a7.4 7.4 0 0 1-1.7.7l-.2 1.1c-.2 1-1.6 1-1.8 0l-.2-1.1a7.4 7.4 0 0 1-1.7-.7l-1 .6c-.9.5-1.9-.5-1.4-1.4l.6-1a7.4 7.4 0 0 1-.7-1.7l-1.1-.2c-1-.2-1-1.6 0-1.8l1.1-.2a7.4 7.4 0 0 1 .7-1.7l-.6-1c-.5-.9.5-1.9 1.4-1.4l1 .6a7.4 7.4 0 0 1 1.7-.7l.2-1.1Z"
              />
              <circle cx="11.2" cy="10.8" r="2.4" />
            </svg>
          </button>
        </header>

        <section className="flex flex-1 flex-col items-center justify-center py-16 text-center">
          <div className="card mt-12 w-full max-w-xl border border-base-content/10 bg-base-100 shadow-2xl shadow-black/10">
            <div className="card-body items-center p-6 sm:p-10">
              <div className="mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-primary/10 text-primary">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-8 w-8"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.7}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 16V4m0 0L7 9m5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"
                  />
                </svg>
              </div>

              <h3 className="text-xl font-bold">Load your game</h3>

              <p className="mt-2 text-sm text-base-content/50">
                Select a ROM file from your device to start playing.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".nes"
                className="hidden"
                onChange={(event) => loadGame(event.target.files?.[0])}
              />

              <button
                className="btn btn-primary mt-7 w-full max-w-xs"
                disabled={loading}
                onClick={() => fileInputRef.current?.click()}
              >
                {loading ? (
                  <>
                    <span className="loading loading-spinner loading-sm" />
                    Loading game...
                  </>
                ) : (
                  <>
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
                        d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Zm0 0v6h6"
                      />
                    </svg>
                    Choose ROM file
                  </>
                )}
              </button>

              {error && (
                <div role="alert" className="alert alert-error mt-5 text-sm">
                  <span>{error}</span>
                </div>
              )}

              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <span className="badge badge-ghost">.NES files</span>
                <span className="badge badge-ghost">Local files</span>
                <span className="badge badge-ghost">256 × 240</span>
              </div>
            </div>
          </div>
        </section>

        <footer className="border-t border-base-content/10 py-5 text-center text-xs text-base-content/40">
          OLDRETROBOX · MADE FOR RETRO GAMING
        </footer>
      </div>
    </main>
  );
}
