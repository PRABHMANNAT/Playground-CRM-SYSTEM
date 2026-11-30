export const MEETING_AUDIO_LIMIT = 4 * 1024 * 1024;
export const MEETING_AUDIO_TYPES = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  mp4: "video/mp4",
  wav: "audio/wav",
  webm: "audio/webm",
  ogg: "audio/ogg",
  flac: "audio/flac",
} as const;

export function meetingAudioType(filename: string) {
  const extension = filename.split(".").at(-1)?.toLowerCase();
  return extension && Object.prototype.hasOwnProperty.call(MEETING_AUDIO_TYPES, extension)
    ? MEETING_AUDIO_TYPES[extension as keyof typeof MEETING_AUDIO_TYPES]
    : undefined;
}
