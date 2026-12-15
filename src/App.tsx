
import { useEffect, useRef, useState } from "react";
import * as jsnes from "jsnes";

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const emulatorRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const frameIdRef = useRef<number | null>(null);
  const runningRef = useRef(false);
  const lastTimeRef = useRef(0);
  const accumulatorRef = useRef(0);

  const [status, setStatus] = useState("Select a NES ROM to begin");
  const [fileName, setFileName] = useState("");

  // Stop the current animation loop
  function stopEmulation() {
    runningRef.current = false;

    if (frameIdRef.current !== null) {
      cancelAnimationFrame(frameIdRef.current);
      frameIdRef.current = null;
    }

    lastTimeRef.current = 0;
    accumulatorRef.current = 0;
  }

  // Start the NES frame loop
  function startEmulation() {
    const nes = emulatorRef.current;

    if (!nes) return;

    stopEmulation();

    runningRef.current = true;
    lastTimeRef.current = 0;
    accumulatorRef.current = 0;

    const frameTime = 1000 / 60;

    function runFrame(timestamp: number) {
      if (!runningRef.current) return;

      if (lastTimeRef.current === 0) {
        lastTimeRef.current = timestamp;
      }

      const delta = Math.min(
        timestamp - lastTimeRef.current,
        100
      );

      lastTimeRef.current = timestamp;
      accumulatorRef.current += delta;

      try {
        let frames = 0;

        while (
          accumulatorRef.current >= frameTime &&
          frames < 5
        ) {
          nes.frame();

          accumulatorRef.current -= frameTime;
          frames++;
        }
      } catch (error) {
        console.error("NES FRAME ERROR:", error);

        stopEmulation();

        setStatus(
          "Emulation crashed: " +
          (error instanceof Error ? error.message : String(error))
        );

        return;
      }

      frameIdRef.current = requestAnimationFrame(runFrame);
    }

    // THIS ACTUALLY STARTS THE GAME
    frameIdRef.current = requestAnimationFrame(runFrame);
  }

  // Initialize emulator and canvas
  useEffect(() => {
    if (!containerRef.current) return;

    const canvas = document.createElement("canvas");

    canvas.width = 256;
    canvas.height = 240;

    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.imageRendering = "pixelated";

    containerRef.current.replaceChildren(canvas);

    const ctx = canvas.getContext("2d");

    if (!ctx) {
      setStatus("Could not initialize canvas");
      return;
    }

    const imageData = ctx.createImageData(256, 240);

    const nes = new jsnes.NES({
      emulateSound: false,

      onFrame(frameBuffer: Uint32Array) {
        for (let i = 0; i < frameBuffer.length; i++) {
          const pixel = frameBuffer[i] >>> 0;
          const index = i * 4;

          // Swap red and blue channels
          imageData.data[index] = pixel & 0xff;
          imageData.data[index + 1] = (pixel >>> 8) & 0xff;
          imageData.data[index + 2] = (pixel >>> 16) & 0xff;
          imageData.data[index + 3] = 255;
        }

        ctx.putImageData(imageData, 0, 0);
      },

      onStatusUpdate(message: string) {
        console.log("NES:", message);
      },
    });

    emulatorRef.current = nes;

    return () => {
      stopEmulation();

      emulatorRef.current = null;

      containerRef.current?.replaceChildren();
    };
  }, []);

  // Load ROM from file picker
  async function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    try {
      stopEmulation();

      setStatus("Loading ROM...");
      setFileName(file.name);

      const bytes = new Uint8Array(
        await file.arrayBuffer()
      );

      // Validate NES ROM header
      if (
        bytes.length < 16 ||
        bytes[0] !== 0x4e ||
        bytes[1] !== 0x45 ||
        bytes[2] !== 0x53 ||
        bytes[3] !== 0x1a
      ) {
        throw new Error("Invalid NES ROM file");
      }

      const nes = emulatorRef.current;

      if (!nes) {
        throw new Error("Emulator not initialized");
      }

      // Load ROM
      nes.loadROM(bytes);

      // START EMULATION
      startEmulation();

      setStatus("Game running");
    } catch (error) {
      console.error("ROM loading error:", error);

      stopEmulation();

      setStatus(
        error instanceof Error
          ? error.message
          : "Failed to load ROM"
      );
    } finally {
      event.target.value = "";
    }
  }

  // Controller input
  function control(name: string) {
    const code = jsnes.Controller[name as keyof typeof jsnes.Controller];

    return {
      onPointerDown(event: React.PointerEvent<HTMLButtonElement>) {
        event.preventDefault();

        if (typeof code !== "number") return;

        event.currentTarget.setPointerCapture(event.pointerId);

        emulatorRef.current?.buttonDown(1, code);
      },

      onPointerUp(event: React.PointerEvent<HTMLButtonElement>) {
        event.preventDefault();

        if (typeof code !== "number") return;

        emulatorRef.current?.buttonUp(1, code);
      },

      onPointerCancel() {
        if (typeof code !== "number") return;

        emulatorRef.current?.buttonUp(1, code);
      },

      onLostPointerCapture() {
        if (typeof code !== "number") return;

        emulatorRef.current?.buttonUp(1, code);
      },
    };
  }

  // Keyboard controls
  useEffect(() => {
    const keyMap: Record<string, number> = {
      ArrowUp: jsnes.Controller.BUTTON_UP,
      ArrowDown: jsnes.Controller.BUTTON_DOWN,
      ArrowLeft: jsnes.Controller.BUTTON_LEFT,
      ArrowRight: jsnes.Controller.BUTTON_RIGHT,

      KeyX: jsnes.Controller.BUTTON_A,
      KeyZ: jsnes.Controller.BUTTON_B,

      Enter: jsnes.Controller.BUTTON_START,
      ControlRight: jsnes.Controller.BUTTON_SELECT,
    };

    function handleKeyDown(event: KeyboardEvent) {
      const button = keyMap[event.code];

      if (button === undefined) return;

      event.preventDefault();

      emulatorRef.current?.buttonDown(1, button);
    }

    function handleKeyUp(event: KeyboardEvent) {
      const button = keyMap[event.code];

      if (button === undefined) return;

      event.preventDefault();

      emulatorRef.current?.buttonUp(1, button);
    }

    function releaseAllKeys() {
      Object.values(keyMap).forEach((button) => {
        emulatorRef.current?.buttonUp(1, button);
      });
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", releaseAllKeys);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", releaseAllKeys);
    };
  }, []);

  const buttonClass =
    "flex items-center justify-center select-none touch-none " +
    "active:scale-90 transition-transform bg-zinc-700 " +
    "hover:bg-zinc-600 text-white shadow-lg";

  return (
    <main className="min-h-screen bg-zinc-950 text-white px-4 py-6 sm:px-8">

      {/* Header */}
      <header className="max-w-5xl mx-auto flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black">
            OLD<span className="text-green-400">RETRO</span>BOX
          </h1>

          <p className="text-xs text-zinc-500 mt-1 tracking-widest">
            NES EMULATOR PLAYER
          </p>
        </div>

        <span className="text-xs px-3 py-2 rounded-full bg-green-400/10 text-green-400 border border-green-400/20">
          JSNES ENGINE
        </span>
      </header>

      <section className="max-w-5xl mx-auto">

        {/* File Picker */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-5">

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">

            <div className="min-w-0">
              <h2 className="font-bold text-lg">
                Load NES Game
              </h2>

              <p className="text-sm text-zinc-500 mt-1">
                Select a .nes ROM from your device
              </p>

              {fileName && (
                <p className="text-green-400 text-xs mt-2 truncate">
                  Selected: {fileName}
                </p>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".nes,application/octet-stream"
              onChange={handleFileChange}
              className="hidden"
            />

            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full sm:w-auto flex items-center justify-center gap-2 bg-green-500 hover:bg-green-400 text-black font-bold px-6 py-3 rounded-xl transition"
            >
              <span>📁</span>
              Choose ROM File
            </button>

          </div>
        </div>

        {/* Status */}
        <div className="flex items-center gap-2 text-sm text-zinc-400 mb-4">
          <span className="w-2 h-2 rounded-full bg-green-400" />
          {status}
        </div>

        {/* Emulator Screen */}
        <div className="bg-black border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
          <div
            ref={containerRef}
            className="w-full aspect-[4/3] flex items-center justify-center overflow-hidden [&_canvas]:!w-full [&_canvas]:!h-full [&_canvas]:!object-contain [&_canvas]:!image-pixelated"
          />
        </div>

        {/* Controls */}
        <div className="mt-8 flex items-center justify-between gap-2 sm:gap-8 max-w-2xl mx-auto">

          {/* D-Pad */}
          <div className="grid grid-cols-3 grid-rows-3 gap-1 sm:gap-2">
            <span />

            <button
              {...control("BUTTON_UP")}
              className={`${buttonClass} w-11 h-11 sm:w-14 sm:h-14 rounded-xl text-2xl`}
            >
              ▲
            </button>

            <span />

            <button
              {...control("BUTTON_LEFT")}
              className={`${buttonClass} w-11 h-11 sm:w-14 sm:h-14 rounded-xl text-2xl`}
            >
              ◀
            </button>

            <span className="bg-zinc-800 rounded-lg" />

            <button
              {...control("BUTTON_RIGHT")}
              className={`${buttonClass} w-11 h-11 sm:w-14 sm:h-14 rounded-xl text-2xl`}
            >
              ▶
            </button>

            <span />

            <button
              {...control("BUTTON_DOWN")}
              className={`${buttonClass} w-11 h-11 sm:w-14 sm:h-14 rounded-xl text-2xl`}
            >
              ▼
            </button>

            <span />
          </div>

          {/* Start / Select */}
          <div className="flex flex-col gap-4">
            <button
              {...control("BUTTON_SELECT")}
              className="bg-zinc-800 border border-zinc-700 px-4 py-2 rounded-full text-xs font-bold"
            >
              SELECT
            </button>

            <button
              {...control("BUTTON_START")}
              className="bg-zinc-800 border border-zinc-700 px-4 py-2 rounded-full text-xs font-bold"
            >
              START
            </button>
          </div>

          {/* A / B */}
          <div className="flex gap-2 sm:gap-4 items-center rotate-[-15deg]">
            <button
              {...control("BUTTON_B")}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-red-700 text-white font-black text-xl shadow-lg active:scale-90"
            >
              B
            </button>

            <button
              {...control("BUTTON_A")}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-red-700 text-white font-black text-xl shadow-lg active:scale-90"
            >
              A
            </button>
          </div>

        </div>
      </section>
    </main>
  );
}
