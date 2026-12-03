import { unlockBotAudio } from "@/lib/botSounds";

export interface BotCelebrationPayload {
  headline: string;
  userName?: string;
  bodyMessage?: string;
  subMessage?: string;
  durationMs?: number;
}

export const BOT_CELEBRATION_EVENT = "bspnws:bot-celebration";
const STORAGE_KEY = "bspnws_bot_celebration_payload";

/**
 * Resolves the current volunteer's display name from localStorage if not explicitly provided.
 */
export function resolveStoredVolunteerName(): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = window.localStorage.getItem("volunteer_data");
    if (!raw) return "";
    const parsed = JSON.parse(raw);
    return (
      [parsed?.firstName, parsed?.lastName]
        .filter(Boolean)
        .join(" ")
        .trim() ||
      parsed?.name?.trim() ||
      ""
    );
  } catch {
    return "";
  }
}

/**
 * Triggers the centered AI robot celebration popup with the cartoon corkboard.
 * Persists briefly in sessionStorage in case the caller immediately navigates to another route.
 */
export function triggerBotCelebration(payload: BotCelebrationPayload): void {
  if (typeof window === "undefined") return;
  unlockBotAudio();

  const resolvedPayload: BotCelebrationPayload = {
    ...payload,
    userName: payload.userName?.trim() || resolveStoredVolunteerName() || "Volunteer",
    durationMs: payload.durationMs ?? 3000,
  };

  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(resolvedPayload));
  } catch {
    // ignore storage errors
  }

  window.dispatchEvent(
    new CustomEvent<BotCelebrationPayload>(BOT_CELEBRATION_EVENT, {
      detail: resolvedPayload,
    })
  );
}

export function consumePendingBotCelebration(): BotCelebrationPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(STORAGE_KEY);
    return JSON.parse(raw) as BotCelebrationPayload;
  } catch {
    return null;
  }
}

export function clearPendingBotCelebration(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
