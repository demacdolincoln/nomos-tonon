import { PPQ, type Measure, type Score, type Track } from "./score";

interface BlankScoreOptions {
  measures?: number;
  timeSignature?: [number, number];
  bpm?: number;
  tuningName?: string;
  tuningStrings?: number[];
}

/**
 * Cria uma partitura em branco (sem notas) para nova composição.
 * Padrões: 4/4, 8 compassos, 90 BPM, uma trilha com a afinação informada.
 */
export function createBlankScore({
  measures = 8,
  timeSignature = [4, 4],
  bpm = 90,
  tuningName = "Padrão",
  tuningStrings = [40, 45, 50, 55, 59, 64],
}: BlankScoreOptions = {}): Score {
  const beatsPerMeasure = timeSignature[0];
  // denominador 4 = semínima = PPQ ticks por batida
  const measureDuration = PPQ * beatsPerMeasure;

  const measuresArr: Measure[] = [];
  for (let i = 0; i < measures; i++) {
    measuresArr.push({ start: i * measureDuration, duration: measureDuration, timeSignature });
  }

  const track: Track = {
    name: "Violão",
    tuning: { name: tuningName, strings: tuningStrings },
    capo: 0,
    notes: [],
  };

  return {
    measures: measuresArr,
    tempos: [{ tick: 0, bpm }],
    tracks: [track],
    sections: [],
    annotations: [],
  };
}
