import { useEffect, useRef } from "react";
import { emulator } from "../../engine";

export function ScreenPage() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const detachScreen = emulator.attachScreen(containerRef.current);
    const detachKeyboard = emulator.attachKeyboard();

    return () => {
      detachScreen();
      detachKeyboard();
    };
  }, []);

  return (
    <main className="fixed inset-0 bg-black flex items-center justify-center overflow-hidden">
      <div
        ref={containerRef}
        className="w-full h-full flex items-center justify-center"
      />
    </main>
  );
}
