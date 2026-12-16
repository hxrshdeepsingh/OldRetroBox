import { useNavigate } from "react-router-dom";
import { emulator } from "../../engine";
import { Button } from "../../components/ui/button";

export function HomePage() {
  const navigate = useNavigate();

  async function loadGame(file?: File) {
    if (!file) return;

    await emulator.loadROM(file);
    navigate("/screen");
  }

  async function openSettings() {
    navigate("/settings");
  }

  return (
    <main>
      <h1>OldRetroBox</h1>

      <input
        type="file"
        accept=".nes"
        onChange={(e) => loadGame(e.target.files?.[0])}
      />

      <Button onClick={openSettings}>Open Settings</Button>
    </main>
  );
}
