
import { useEffect, useState } from "react";
import { emulator } from "../../engine";
import { useNavigate } from "react-router-dom";

const defaults = {
    BUTTON_UP: "ArrowUp",
    BUTTON_DOWN: "ArrowDown",
    BUTTON_LEFT: "ArrowLeft",
    BUTTON_RIGHT: "ArrowRight",
    BUTTON_A: "KeyX",
    BUTTON_B: "KeyZ",
    BUTTON_START: "Enter",
    BUTTON_SELECT: "ControlRight",
};

const labels: Record<string, string> = {
    BUTTON_UP: "Up",
    BUTTON_DOWN: "Down",
    BUTTON_LEFT: "Left",
    BUTTON_RIGHT: "Right",
    BUTTON_A: "A",
    BUTTON_B: "B",
    BUTTON_START: "Start",
    BUTTON_SELECT: "Select",
};

export function SettingsPage() {
    const navigate = useNavigate();
    const [keys, setKeys] = useState(defaults);
    const [listening, setListening] = useState<string | null>(null);
    const [volume, setVolume] = useState(100);

    useEffect(() => {
        emulator.setKeyMapping(keys);
    }, [keys]);

    useEffect(() => {
        if (!listening) return;

        const handleKey = (e: KeyboardEvent) => {
            e.preventDefault();
            setKeys(prev => ({ ...prev, [listening]: e.code }));
            setListening(null);
        };

        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [listening]);

    return (
        <main className="min-h-screen bg-zinc-950 text-white p-8">
            <h1 className="text-3xl font-bold mb-8">Settings</h1>

            <section className="max-w-xl bg-zinc-900 p-6 rounded-xl mb-6">
                <h2 className="text-xl font-bold mb-4">Key Mapping</h2>

                <div className="space-y-3">
                    {Object.entries(keys).map(([button, key]) => (
                        <div key={button} className="flex justify-between items-center">
                            <span>{labels[button]}</span>

                            <button
                                onClick={() => setListening(button)}
                                className="bg-zinc-700 px-5 py-2 rounded-lg min-w-32"
                            >
                                {listening === button ? "Press a key..." : key}
                            </button>
                        </div>
                    ))}
                </div>

                <button
                    onClick={() => setKeys(defaults)}
                    className="mt-5 text-green-400"
                >
                    Reset defaults
                </button>

                <button onClick={() => navigate("/")} className="mt-5 text-green-400">
                    Home
                </button>



            </section>

            <section className="max-w-xl bg-zinc-900 p-6 rounded-xl">
                <div className="flex justify-between mb-4">
                    <h2 className="text-xl font-bold">Volume</h2>
                    <span>{volume}%</span>
                </div>

                <input
                    type="range"
                    min="0"
                    max="100"
                    value={volume}
                    onChange={e => setVolume(Number(e.target.value))}
                    className="w-full accent-green-500"
                />
            </section>
        </main>
    );
}
