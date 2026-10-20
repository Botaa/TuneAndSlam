import { PRESETS, Tuning, normalizeNote, validateTuning } from "./tunings";

export const STORAGE_KEY = "tuneandslam.tunings.v1";
export const MAX_CUSTOM_TUNINGS = 50;
export type SavedTunings = { custom: Tuning[]; selectedId: string };
export const EMPTY_SAVED: SavedTunings = { custom: [], selectedId: "standard" };

export function parseSavedTunings(raw: string | null): SavedTunings {
  if (!raw) return EMPTY_SAVED;
  const data: unknown = JSON.parse(raw);
  if (!data || typeof data !== "object" || !("version" in data) || data.version !== 1 ||
    !("custom" in data) || !Array.isArray(data.custom) || data.custom.length > MAX_CUSTOM_TUNINGS) {
    throw new Error("Unrecognized saved tuning data.");
  }
  const ids = new Set<string>();
  const custom = data.custom.map((item: unknown): Tuning => {
    if (!item || typeof item !== "object" ||
      !("id" in item) || typeof item.id !== "string" || !/^custom-[\w-]{1,80}$/.test(item.id) ||
      !("name" in item) || typeof item.name !== "string" ||
      !("notes" in item) || !Array.isArray(item.notes) || !item.notes.every((note) => typeof note === "string") ||
      validateTuning(item.name, item.notes) || ids.has(item.id)) {
      throw new Error("Invalid saved tuning.");
    }
    ids.add(item.id);
    return { id: item.id, name: item.name.trim(), notes: item.notes.map(normalizeNote) };
  });
  const selectedId = "selectedId" in data && typeof data.selectedId === "string" &&
    [...PRESETS, ...custom].some((tuning) => tuning.id === data.selectedId) ? data.selectedId : "standard";
  return { custom, selectedId };
}

export function saveTunings(storage: Pick<Storage, "setItem">, state: SavedTunings): void {
  const serialized = JSON.stringify({ version: 1, ...state });
  parseSavedTunings(serialized);
  storage.setItem(STORAGE_KEY, serialized);
}
