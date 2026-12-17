/**
 * Asks the phone to hold this screen upright or sideways. Works in the installed app on most Android
 * phones; elsewhere (iPhone, browser tabs) it quietly does nothing and the game shows a hint instead.
 */
export function lockOrientation(kind: "portrait" | "landscape"): void {
  try {
    const o = screen.orientation as ScreenOrientation & { lock?: (k: string) => Promise<void> };
    o?.lock?.(kind).catch(() => {});
  } catch {
    /* not supported */
  }
}
