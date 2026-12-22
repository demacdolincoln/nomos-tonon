/** Monta arquivos MIDI mínimos para os testes. Eventos: [delta, ...bytes]. */
const bytes = (value: number, size: number) => Array.from({ length: size }, (_, i) => (value >> (8 * (size - 1 - i))) & 255);
const variable = (v: number): number[] => (v < 128 ? [v] : [...variable(v >> 7).map((b) => b | 128), v & 127]);
const chunk = (id: string, data: number[]) => [...id].map((c) => c.charCodeAt(0)).concat(bytes(data.length, 4), data);

export function midi(tracks: number[][][], { format = 1, division = 96 } = {}): Uint8Array {
  const body = tracks.flatMap((events) =>
    chunk("MTrk", [...events.flatMap(([delta = 0, ...data]) => [...variable(delta), ...data]), 0, 255, 47, 0]));
  return Uint8Array.from([...chunk("MThd", [...bytes(format, 2), ...bytes(tracks.length, 2), ...bytes(division, 2)]), ...body]);
}
export const on = (delta: number, pitch: number, channel = 0) => [delta, 0x90 | channel, pitch, 90];
export const off = (delta: number, pitch: number, channel = 0) => [delta, 0x80 | channel, pitch, 0];
