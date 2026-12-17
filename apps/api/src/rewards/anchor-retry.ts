const BASE_MS = 30_000;
const MAX_MS = 60 * 60 * 1000;

export interface AnchorAttempt {
  anchored: boolean;
  retryInMs: number | null;
}

/** Runs one anchoring attempt. It never throws, so callers cannot be blocked by it. */
export async function tryAnchor(
  anchor: () => Promise<void>,
  previousFailures: number,
): Promise<AnchorAttempt> {
  try {
    await anchor();
    return { anchored: true, retryInMs: null };
  } catch {
    return { anchored: false, retryInMs: Math.min(BASE_MS * 2 ** previousFailures, MAX_MS) };
  }
}
