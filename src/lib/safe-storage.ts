import type { Appearance, WorkspaceState } from "@/types";

export const APPEARANCE_KEY = "agentvault:v1:appearance";
export const WORKSPACE_KEY = "agentvault:v1:workspace";

function hasWindow(): boolean {
  return typeof window !== "undefined";
}

/** Safe JSON reader: never throws in SSR, private mode, or on corrupt data. */
export function readStorage<T>(key: string): T | null {
  if (!hasWindow()) return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/** Safe JSON writer. Returns false when storage is unavailable or full. */
export function writeStorage(key: string, value: unknown): boolean {
  if (!hasWindow()) return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeStorage(key: string): void {
  if (!hasWindow()) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Storage unavailable — nothing to remove.
  }
}

export function isAppearance(value: unknown): value is Appearance {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<Appearance>;
  return (
    (candidate.theme === "light" || candidate.theme === "dark") &&
    (candidate.accent === "lime" || candidate.accent === "cyan" || candidate.accent === "amber")
  );
}

export function isWorkspaceState(value: unknown): value is WorkspaceState {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<WorkspaceState>;
  const arrayKeys: Array<keyof WorkspaceState> = [
    "projects",
    "approvals",
    "invoices",
    "members",
    "apiKeys",
    "integrations",
    "auditEvents",
    "webhookDeliveries",
  ];
  return (
    candidate.version === 1 &&
    typeof candidate.brandName === "string" &&
    candidate.brandName.trim().length > 0 &&
    arrayKeys.every((key) => Array.isArray(candidate[key]))
  );
}

export function readAppearance(): Appearance | null {
  const value = readStorage<unknown>(APPEARANCE_KEY);
  return isAppearance(value) ? value : null;
}

export function readWorkspace(): WorkspaceState | null {
  const value = readStorage<unknown>(WORKSPACE_KEY);
  return isWorkspaceState(value) ? value : null;
}

export function writeAppearance(appearance: Appearance): boolean {
  return writeStorage(APPEARANCE_KEY, appearance);
}

export function writeWorkspace(state: WorkspaceState): boolean {
  return writeStorage(WORKSPACE_KEY, state);
}

export function clearPersistedState(): void {
  removeStorage(APPEARANCE_KEY);
  removeStorage(WORKSPACE_KEY);
}
