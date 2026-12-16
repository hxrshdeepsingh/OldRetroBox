import { useEffect, useRef, useState } from "react";
import { emulator } from "../../engine";
import { toggleGameFullscreen } from "../../services/fullscreen";
import { ArrowLeft, Maximize, Minimize, Volume2 } from "lucide-react";

export function ScreenPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(
    Boolean(document.fullscreenElement),
  );
  const [soundEnabled, setSoundEnabled] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;

    const detachScreen = emulator.attachScreen(containerRef.current);
    const detachKeyboard = emulator.attachKeyboard();

    return () => {
      detachScreen();
      detachKeyboard();
    };
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  async function handleFullscreenToggle() {
    await toggleGameFullscreen();
  }

  async function handleEnableSound() {
    try {
      await emulator.enableAudio();
      setSoundEnabled(true);
    } catch (error) {
      console.error("Unable to enable audio:", error);
    }
  }

  return (
    <main className="fixed inset-0 bg-black flex items-center justify-center overflow-hidden">
      <div
        ref={containerRef}
        className="w-full h-full flex items-center justify-center"
      />

      {/* Floating Controls */}
      <div className="fixed top-5 left-5 right-5 z-50 flex justify-between pointer-events-none">
        <button
          onClick={() => window.history.back()}
          className="w-12 h-12 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center shadow-lg pointer-events-auto active:scale-90 transition"
          aria-label="Go back"
        >
          <ArrowLeft size={22} />
        </button>

        <div className="flex gap-3 pointer-events-auto">
          {!soundEnabled && (
            <button
              onClick={handleEnableSound}
              className="w-12 h-12 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center shadow-lg active:scale-90 transition"
              aria-label="Enable sound"
              title="Enable sound"
            >
              <Volume2 size={22} />
            </button>
          )}

          <button
            onClick={handleFullscreenToggle}
            className="w-12 h-12 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center shadow-lg active:scale-90 transition"
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          >
            {isFullscreen ? <Minimize size={22} /> : <Maximize size={22} />}
          </button>
        </div>
      </div>
    </main>
  );
}
