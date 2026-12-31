const KEY_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
let fallbackCounter = 0;

/** Collision-resistant runtime id that works in every browser and during SSR. */
export function createId(prefix: string): string {
  fallbackCounter += 1;
  const random =
    typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.randomUUID === "function"
      ? globalThis.crypto.randomUUID().replace(/-/g, "").slice(0, 10)
      : `${Date.now().toString(36)}${fallbackCounter.toString(36)}`;
  return `${prefix}_${random}${fallbackCounter.toString(36)}`;
}

function randomChars(length: number): string {
  const bytes = new Uint8Array(length);
  if (typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    const seed = Date.now();
    for (let i = 0; i < length; i += 1) {
      bytes[i] = (seed + i * 131 + fallbackCounter) % 256;
    }
  }
  let out = "";
  for (let i = 0; i < length; i += 1) {
    const byte = bytes[i] ?? 0;
    out += KEY_CHARS[byte % KEY_CHARS.length] ?? "x";
  }
  return out;
}

/**
 * Generates a fake, display-once demo API key. Mock only: nothing is sent to a
 * server and only the masked form is ever persisted.
 */
export function generateDemoKey(): string {
  return `av_live_${randomChars(24)}`;
}

export function maskDemoKey(rawKey: string): string {
  const last4 = rawKey.slice(-4);
  return `av_live_${"•".repeat(12)}${last4}`;
}

export function lastFour(rawKey: string): string {
  return rawKey.slice(-4);
}
