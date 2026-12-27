import { useCallback, useEffect, useRef, useState } from "react";
import { player, type NoteEvent } from "../../services/audio";

export function usePlayback() {
  const [playing, setPlaying] = useState("");
  const timer = useRef<number | undefined>(undefined);
  const stop = useCallback(() => {
    window.clearTimeout(timer.current);
    player.stop();
    setPlaying("");
  }, []);
  const toggle = (id: string, events: NoteEvent[], bpm?: number) => {
    const same = playing === id;
    stop();
    if (same) return;
    setPlaying(id);
    timer.current = window.setTimeout(stop, player.play(events, bpm) * 1000 + 100);
  };
  useEffect(() => stop, [stop]);
  return { playing, toggle, stop };
}
