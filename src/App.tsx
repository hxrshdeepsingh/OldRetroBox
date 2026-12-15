import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";

function App() {
  const [romUrl, setRomUrl] = useState<string | null>(null);
  const [romName, setRomName] = useState("");

  function handleRomSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".nes")) {
      alert("Please select a .nes ROM file");
      event.target.value = "";
      return;
    }

    setRomName(file.name);
    setRomUrl(URL.createObjectURL(file));
  }

  useEffect(() => {
    return () => {
      if (romUrl) URL.revokeObjectURL(romUrl);
    };
  }, [romUrl]);

  if (romUrl) {
    return (
      <main className="relative h-screen w-screen overflow-hidden bg-black">
        <div className="absolute left-4 top-4 z-10 flex items-center gap-3">
          <button
            onClick={() => setRomUrl(null)}
            className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black hover:bg-gray-200"
          >
            ← Back
          </button>

          <span className="text-sm text-white">{romName}</span>
        </div>

        <iframe
          key={romUrl}
          src={`/player.html?rom=${encodeURIComponent(romUrl)}`}
          title="NES Emulator"
          className="h-full w-full border-0"
          allow="autoplay; fullscreen"
        />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#111] text-white">
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight">NES Player</h1>
        <p className="mt-2 text-sm text-gray-400">
          Select a ROM and start playing.
        </p>
      </div>

      <label className="cursor-pointer rounded-xl bg-white px-6 py-3 font-semibold text-black transition hover:bg-gray-200">
        Load ROM

        <input
          type="file"
          accept=".nes"
          onChange={handleRomSelect}
          className="hidden"
        />
      </label>
    </main>
  );
}

export default App;
