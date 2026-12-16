import * as jsnes from "jsnes";

export type EmulatorStatus =
  "ready" | "loading" | "running" | "stopped" | "error";

export interface EmulatorCallbacks {
  onFrame?: (frameBuffer: Uint32Array) => void;
  onStatusChange?: (status: EmulatorStatus, message: string) => void;
}

export interface EmulatorEngineOptions {
  onFrame?: (frameBuffer: Uint32Array) => void;
  onStatusChange?: (status: EmulatorStatus, message: string) => void;
}

export class EmulatorEngine {
  private nes: jsnes.NES | null = null;

  private frameId: number | null = null;
  private running = false;

  private lastTime = 0;
  private accumulator = 0;

  private readonly frameTime = 1000 / 60;

  private callbacks: EmulatorEngineOptions;

  private audioContext: AudioContext | null = null;
  private audioNode: ScriptProcessorNode | null = null;

  private readonly audioCapacity = 16384;
  private audioBuffer = new Float32Array(16384 * 2);

  private audioRead = 0;
  private audioWrite = 0;

  constructor(options: EmulatorEngineOptions = {}) {
    this.callbacks = options;

    this.initialize();
  }

  // Initialize JSNES
  private initialize(): void {
    this.nes = new jsnes.NES({
      emulateSound: true,
      sampleRate: 48000,

      onFrame: (frameBuffer: Uint32Array) => {
        this.callbacks.onFrame?.(frameBuffer);
      },

      onAudioSample: (left: number, right: number) => {
        this.handleAudioSample(left, right);
      },
    });
  }

  private handleAudioSample(left: number, right: number): void {
    const nextWrite = (this.audioWrite + 1) % this.audioCapacity;

    // Drop samples if the buffer is full.
    if (nextWrite === this.audioRead) return;

    const index = this.audioWrite * 2;

    this.audioBuffer[index] = left;
    this.audioBuffer[index + 1] = right;

    this.audioWrite = nextWrite;
  }

  async enableAudio(): Promise<void> {
    if (!this.audioContext) {
      this.audioContext = new AudioContext({
        sampleRate: 48000,
      });

      this.audioNode = this.audioContext.createScriptProcessor(2048, 0, 2);

      this.audioNode.onaudioprocess = (event) => {
        const left = event.outputBuffer.getChannelData(0);
        const right = event.outputBuffer.getChannelData(1);

        for (let i = 0; i < left.length; i++) {
          if (this.audioRead !== this.audioWrite) {
            const index = this.audioRead * 2;

            left[i] = this.audioBuffer[index];
            right[i] = this.audioBuffer[index + 1];

            this.audioRead = (this.audioRead + 1) % this.audioCapacity;
          } else {
            left[i] = 0;
            right[i] = 0;
          }
        }
      };

      this.audioNode.connect(this.audioContext.destination);
    }

    if (this.audioContext.state !== "running") {
      await this.audioContext.resume();
    }
  }

  private keyMapping: Record<string, string> = {
    BUTTON_UP: "ArrowUp",
    BUTTON_DOWN: "ArrowDown",
    BUTTON_LEFT: "ArrowLeft",
    BUTTON_RIGHT: "ArrowRight",
    BUTTON_A: "KeyX",
    BUTTON_B: "KeyZ",
    BUTTON_START: "Enter",
    BUTTON_SELECT: "ControlRight",
  };

  attachKeyboard(): () => void {
    const resolveButton = (code: string): jsnes.ButtonKey | undefined => {
      const name = Object.keys(this.keyMapping).find(
        (key) => this.keyMapping[key] === code,
      );
      if (!name) return undefined;

      return jsnes.Controller[
        name as keyof typeof jsnes.Controller
      ] as jsnes.ButtonKey;
    };

    const down = (e: KeyboardEvent) => {
      const button = resolveButton(e.code);
      if (button === undefined) return;

      e.preventDefault();
      this.buttonDown(button);
    };

    const up = (e: KeyboardEvent) => {
      const button = resolveButton(e.code);
      if (button === undefined) return;

      e.preventDefault();
      this.buttonUp(button);
    };

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);

    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      this.releaseAllButtons();
    };
  }

  setKeyMapping(mapping: Record<string, string>): void {
    this.keyMapping = { ...mapping };
  }

  attachScreen(container: HTMLDivElement): () => void {
    const canvas = document.createElement("canvas");

    canvas.width = 256;
    canvas.height = 240;

    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.maxWidth = "100%";
    canvas.style.maxHeight = "100%";
    canvas.style.aspectRatio = "256 / 240";
    canvas.style.objectFit = "contain";
    canvas.style.imageRendering = "pixelated";

    const ctx = canvas.getContext("2d");
    if (!ctx) return () => {};

    const imageData = ctx.createImageData(256, 240);

    container.replaceChildren(canvas);

    this.setCallbacks({
      onFrame(frame) {
        for (let i = 0; i < frame.length; i++) {
          const pixel = frame[i] >>> 0;
          const index = i * 4;

          imageData.data[index] = pixel & 255;
          imageData.data[index + 1] = (pixel >>> 8) & 255;
          imageData.data[index + 2] = (pixel >>> 16) & 255;
          imageData.data[index + 3] = 255;
        }

        ctx.putImageData(imageData, 0, 0);
      },
    });

    return () => {
      this.setCallbacks({ onFrame: undefined });
      canvas.remove();
    };
  }

  // Load and validate a ROM
  async loadROM(file: File): Promise<void> {
    try {
      this.stop();

      this.notify("loading", "Loading ROM...");

      const bytes = new Uint8Array(await file.arrayBuffer());

      if (
        bytes.length < 16 ||
        bytes[0] !== 0x4e ||
        bytes[1] !== 0x45 ||
        bytes[2] !== 0x53 ||
        bytes[3] !== 0x1a
      ) {
        throw new Error("Invalid NES ROM file");
      }

      if (!this.nes) {
        throw new Error("Emulator not initialized");
      }

      this.nes.loadROM(bytes);

      this.start();

      this.notify("running", "Game running");
    } catch (error) {
      this.stop();

      const message = error instanceof Error ? error.message : String(error);

      this.notify("error", message);

      throw error;
    }
  }

  // Start the NES frame loop
  start(): void {
    if (!this.nes || this.running) return;

    this.stop();

    this.running = true;
    this.lastTime = 0;
    this.accumulator = 0;

    const runFrame = (timestamp: number) => {
      if (!this.running || !this.nes) return;

      if (this.lastTime === 0) {
        this.lastTime = timestamp;
      }

      const delta = Math.min(timestamp - this.lastTime, 100);

      this.lastTime = timestamp;
      this.accumulator += delta;

      try {
        let frames = 0;

        while (this.accumulator >= this.frameTime && frames < 5) {
          this.nes.frame();

          this.accumulator -= this.frameTime;
          frames++;
        }
      } catch (error) {
        this.stop();

        const message = error instanceof Error ? error.message : String(error);

        this.notify("error", `Emulation crashed: ${message}`);

        return;
      }

      this.frameId = requestAnimationFrame(runFrame);
    };

    this.frameId = requestAnimationFrame(runFrame);
  }

  // Stop the frame loop
  stop(): void {
    this.running = false;

    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }

    this.lastTime = 0;
    this.accumulator = 0;

    this.notify("stopped", "Emulation stopped");
  }

  // Controller input
  buttonDown(button: jsnes.ButtonKey, player: 1 = 1): void {
    this.nes?.buttonDown(player, button);
  }

  buttonUp(button: jsnes.ButtonKey, player: 1 = 1): void {
    this.nes?.buttonUp(player, button);
  }

  // Release all controller buttons
  releaseAllButtons(): void {
    const buttons: jsnes.ButtonKey[] = [
      jsnes.Controller.BUTTON_UP,
      jsnes.Controller.BUTTON_DOWN,
      jsnes.Controller.BUTTON_LEFT,
      jsnes.Controller.BUTTON_RIGHT,
      jsnes.Controller.BUTTON_A,
      jsnes.Controller.BUTTON_B,
      jsnes.Controller.BUTTON_START,
      jsnes.Controller.BUTTON_SELECT,
    ];

    buttons.forEach((button) => {
      this.buttonUp(button);
    });
  }

  // Update callbacks
  setCallbacks(callbacks: EmulatorCallbacks): void {
    this.callbacks = {
      ...this.callbacks,
      ...callbacks,
    };
  }

  // Current emulator state
  isRunning(): boolean {
    return this.running;
  }

  // Cleanup
  destroy(): void {
    this.stop();
    this.releaseAllButtons();

    this.nes = null;
  }

  private notify(status: EmulatorStatus, message: string): void {
    this.callbacks.onStatusChange?.(status, message);
  }
}

// Export JSNES controller constants
export { jsnes };
export const emulator = new EmulatorEngine();
