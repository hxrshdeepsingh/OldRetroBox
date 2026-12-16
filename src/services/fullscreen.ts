export async function enterGameFullscreen(): Promise<boolean> {
  const element = document.documentElement;

  if (!element.requestFullscreen) {
    return false;
  }

  try {
    await element.requestFullscreen({
      navigationUI: "hide",
    });

    try {
      await screen.orientation.lock("landscape");
    } catch {
      // Orientation locking isn't supported everywhere.
    }

    return true;
  } catch (error) {
    console.warn("Fullscreen unavailable:", error);
    return false;
  }
}

export async function exitGameFullscreen(): Promise<void> {
  if (document.fullscreenElement) {
    try {
      await document.exitFullscreen();
    } catch (error) {
      console.warn("Could not exit fullscreen:", error);
    }
  }

  try {
    screen.orientation.unlock();
  } catch {
    // Ignore unsupported browsers.
  }
}

export async function toggleGameFullscreen(): Promise<boolean> {
  if (document.fullscreenElement) {
    await exitGameFullscreen();
    return false;
  }

  return enterGameFullscreen();
}

export function isGameFullscreen(): boolean {
  return Boolean(document.fullscreenElement);
}
