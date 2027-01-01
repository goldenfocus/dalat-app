export const FEMININE_VOICES = ["marin", "coral", "shimmer"] as const;
export const MASCULINE_VOICES = ["cedar", "ash", "echo"] as const;
export const VOICES = [...FEMININE_VOICES, ...MASCULINE_VOICES] as const;
export type VoiceName = (typeof VOICES)[number];
export const DEFAULT_VOICE: VoiceName = "marin";

export function isVoiceName(value: unknown): value is VoiceName {
  return VOICES.some(name => name === value);
}
