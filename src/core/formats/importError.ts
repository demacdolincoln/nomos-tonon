export type ImportErrorCode = "not_midi" | "unsupported_format" | "unsupported_timing" | "truncated" | "no_notes";

export class ImportError extends Error {
  constructor(readonly code: ImportErrorCode, readonly position: number) {
    super(`${code} (byte ${position})`);
    this.name = "ImportError";
  }
}
export interface ImportWarning { code: "percussion_ignored" | "note_without_end" | "extra_voices" | "track_without_durations" | "durations_estimated"; tick: number }
