import { useEffect, useMemo, useState } from "react";
import type { Tuning } from "../../core/model/score";
import {
  CAPO_MAX,
  clampCapo,
  isPreset,
  midiToNoteName,
  presetNames,
  presetTuning,
  stringsToTuning,
} from "../../core/tuning";
import css from "../app.module.css";

const CUSTOM = "Personalizada";
const STRING_RANGE = Array.from({ length: 61 }, (_, i) => 24 + i); // C1..C6

interface Props {
  open: boolean;
  onClose: () => void;
  onApply: (tuning: Tuning, capo: number) => void;
  tuning: Tuning;
  capo: number;
}

/** Painel de afinação e capo (item 5.4): predefinições, nota por corda e capo. */
export function TuningPanel({ open, onClose, onApply, tuning, capo }: Props) {
  const [preset, setPreset] = useState(isPreset(tuning.name) ? tuning.name : CUSTOM);
  const [strings, setStrings] = useState<number[]>([...tuning.strings]);
  const [customName, setCustomName] = useState(isPreset(tuning.name) ? CUSTOM : tuning.name);
  const [capoValue, setCapoValue] = useState(capo);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const options = useMemo(() => {
    const set = new Set<number>(STRING_RANGE);
    for (const m of tuning.strings) set.add(m);
    for (const m of strings) set.add(m);
    return [...set].sort((a, b) => a - b);
  }, [tuning.strings, strings]);

  if (!open) return null;

  const choosePreset = (value: string) => {
    setPreset(value);
    if (value === CUSTOM) return;
    const t = presetTuning(value);
    if (t) {
      setStrings([...t.strings]);
      setCustomName(CUSTOM);
    }
  };

  const changeString = (index: number, midi: number) => {
    const next = [...strings];
    next[index] = midi;
    setStrings(next);
    setPreset(CUSTOM);
  };

  const apply = () => {
    const name = preset === CUSTOM ? customName.trim() || CUSTOM : preset;
    const next = preset === CUSTOM
      ? stringsToTuning(name, strings)
      : presetTuning(preset)!;
    onApply(next, clampCapo(capoValue));
    onClose();
  };

  return (
    <div
      className={css.helpOverlay}
      role="dialog"
      aria-modal="true"
      aria-label="Afinação e capo"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className={css.tuningPanel} onClick={(e) => e.stopPropagation()}>
        <h3 className={css.tuningTitle}>Afinação e capo</h3>

        <label className={css.tuningLabel}>
          Predefinição
          <select value={preset} onChange={(e) => choosePreset(e.target.value)}>
            {presetNames().map((p) => <option key={p} value={p}>{p}</option>)}
            <option value={CUSTOM}>{CUSTOM}</option>
          </select>
        </label>

        <div className={css.tuningStringHeader} aria-hidden="true">
          <span>Corda</span>
          <span>Nota</span>
        </div>
        <div className={css.tuningStrings}>
          {strings.map((midi, i) => {
            const stringNum = 6 - i;
            return (
              <div key={stringNum} className={css.tuningStringRow}>
                <label htmlFor={`tuning-string-${stringNum}`} className={css.tuningStringLabel}>
                  {stringNum}ª
                </label>
                <select
                  id={`tuning-string-${stringNum}`}
                  value={midi}
                  onChange={(e) => changeString(i, Number(e.target.value))}
                  aria-label={`Nota da corda ${stringNum}`}
                >
                  {options.map((m) => (
                    <option key={m} value={m}>{midiToNoteName(m)}</option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>

        {preset === CUSTOM && (
          <label className={css.tuningLabel}>
            Nome da afinação
            <input
              type="text"
              value={customName === CUSTOM ? "" : customName}
              placeholder={CUSTOM}
              onChange={(e) => setCustomName(e.target.value)}
            />
          </label>
        )}

        <label className={css.tuningLabel}>
          Capo (casas)
          <input
            type="number"
            min={0}
            max={CAPO_MAX}
            value={capoValue}
            onChange={(e) => setCapoValue(clampCapo(Number(e.target.value)))}
          />
        </label>

        <p className={css.tuningCurrent}>
          {strings.map((m, i) => `${6 - i}: ${midiToNoteName(m)}`).join("  ·  ")}
          {capoValue > 0 ? `  ·  capo ${capoValue}` : ""}
        </p>

        <div className={css.tuningActions}>
          <button type="button" onClick={onClose} className={css.tuningCancel}>Cancelar</button>
          <button type="button" className={css.play} onClick={apply}>Aplicar</button>
        </div>
      </div>
    </div>
  );
}
