import { useCallback, useEffect, useRef, useState } from "react";

type Props = {
  keyMapping: Record<string, string>;
};

const controls = [
  { id: "BUTTON_UP", label: "↑", type: "direction" },
  { id: "BUTTON_LEFT", label: "←", type: "direction" },
  { id: "BUTTON_RIGHT", label: "→", type: "direction" },
  { id: "BUTTON_DOWN", label: "↓", type: "direction" },
  { id: "BUTTON_A", label: "A", type: "action" },
  { id: "BUTTON_B", label: "B", type: "action" },
  { id: "BUTTON_START", label: "START", type: "system" },
  { id: "BUTTON_SELECT", label: "SELECT", type: "system" },
] as const;

function dispatchKey(type: "keydown" | "keyup", code: string) {
  window.dispatchEvent(
    new KeyboardEvent(type, {
      code,
      key: code,
      bubbles: true,
      cancelable: true,
    }),
  );
}

export function TouchController({ keyMapping }: Props) {
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const pressedKeys = useRef(new Set<string>());

  useEffect(() => {
    const touchDevice =
      navigator.maxTouchPoints > 0 ||
      window.matchMedia("(pointer: coarse)").matches;

    setIsTouchDevice(touchDevice);
  }, []);

  const press = useCallback(
    (button: string) => {
      const code = keyMapping[button];

      if (!code || pressedKeys.current.has(code)) return;

      pressedKeys.current.add(code);
      dispatchKey("keydown", code);
    },
    [keyMapping],
  );

  const release = useCallback(
    (button: string) => {
      const code = keyMapping[button];

      if (!code || !pressedKeys.current.has(code)) return;

      pressedKeys.current.delete(code);
      dispatchKey("keyup", code);
    },
    [keyMapping],
  );

  const releaseAll = useCallback(() => {
    pressedKeys.current.forEach((code) => {
      dispatchKey("keyup", code);
    });

    pressedKeys.current.clear();
  }, []);

  useEffect(() => {
    window.addEventListener("blur", releaseAll);

    const handleVisibility = () => {
      if (document.hidden) releaseAll();
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("blur", releaseAll);
      document.removeEventListener("visibilitychange", handleVisibility);
      releaseAll();
    };
  }, [releaseAll]);

  if (!isTouchDevice) return null;

  return (
    <div
      className="touch-controller fixed bottom-0 left-0 right-0 z-40
        flex items-end justify-between px-5 pb-6
        pointer-events-none select-none"
      onContextMenu={(event) => event.preventDefault()}
    >
      {/* D-PAD */}
      <div className="grid grid-cols-3 gap-1 w-36 pointer-events-auto">
        {[
          null,
          controls[0],
          null,
          controls[1],
          null,
          controls[2],
          null,
          controls[3],
          null,
        ].map((control, index) => (
          <div key={index} className="flex justify-center">
            {control && (
              <button
                type="button"
                className="touch-button dpad-button"
                onPointerDown={(event) => {
                  event.preventDefault();
                  event.currentTarget.setPointerCapture(event.pointerId);
                  press(control.id);
                }}
                onPointerUp={() => release(control.id)}
                onPointerCancel={() => release(control.id)}
                onLostPointerCapture={() => release(control.id)}
                aria-label={control.id.replace("BUTTON_", "")}
              >
                {control.label}
              </button>
            )}
          </div>
        ))}
      </div>

      {/* ACTION BUTTONS */}
      <div className="flex flex-col items-center gap-5 pointer-events-auto">
        <div className="flex items-center gap-4">
          {controls
            .filter((control) => control.type === "action")
            .map((control) => (
              <button
                key={control.id}
                type="button"
                className={`touch-button action-button ${
                  control.id === "BUTTON_A" ? "button-a" : "button-b"
                }`}
                onPointerDown={(event) => {
                  event.preventDefault();
                  event.currentTarget.setPointerCapture(event.pointerId);
                  press(control.id);
                }}
                onPointerUp={() => release(control.id)}
                onPointerCancel={() => release(control.id)}
                onLostPointerCapture={() => release(control.id)}
              >
                {control.label}
              </button>
            ))}
        </div>

        <div className="flex gap-3">
          {controls
            .filter((control) => control.type === "system")
            .map((control) => (
              <button
                key={control.id}
                type="button"
                className="touch-button system-button"
                onPointerDown={(event) => {
                  event.preventDefault();
                  event.currentTarget.setPointerCapture(event.pointerId);
                  press(control.id);
                }}
                onPointerUp={() => release(control.id)}
                onPointerCancel={() => release(control.id)}
                onLostPointerCapture={() => release(control.id)}
              >
                {control.label}
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}
