import { createPlayer } from "./player";

export const player = createPlayer(() => new AudioContext());
export { chordEvents, scaleEvents, type NoteEvent } from "./schedule";
