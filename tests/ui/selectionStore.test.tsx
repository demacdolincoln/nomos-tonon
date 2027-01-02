// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useSelection } from "../../src/state/selectionStore";

describe("useSelection (item 2.2)", () => {
  it("começa vazio, seleciona um compasso e alterna com Shift sem duplicar", () => {
    const { result } = renderHook(() => useSelection());
    expect(result.current.selection).toEqual([]);

    act(() => result.current.selectMeasure(0, 0, false));
    expect(result.current.selection).toEqual([{ kind: "measure", measure: 0, staff: 0 }]);

    act(() => result.current.selectMeasure(2, 0, true));
    expect(result.current.selection.map((item) => item.measure)).toEqual([0, 2]);

    act(() => result.current.selectMeasure(2, 0, true));
    expect(result.current.selection.map((item) => item.measure)).toEqual([0]);

    act(() => result.current.selectMeasure(0, 0, false));
    expect(result.current.selection).toEqual([]);
  });

  it("seleciona vários compassos em ordem, sem repetição, e limpa", () => {
    const { result } = renderHook(() => useSelection());
    act(() => result.current.selectMeasures([3, 1, 3, 2]));
    expect(result.current.selection).toEqual([
      { kind: "measure", measure: 1, staff: 0 },
      { kind: "measure", measure: 2, staff: 0 },
      { kind: "measure", measure: 3, staff: 0 },
    ]);
    act(() => result.current.clear());
    expect(result.current.selection).toEqual([]);
  });

  it("alterna elementos individuais (nota/batida)", () => {
    const { result } = renderHook(() => useSelection());
    const note = { kind: "note" as const, measure: 1, staff: 0, voice: 1 as const, beat: 0, note: 0 };
    act(() => result.current.toggle(note));
    expect(result.current.selection).toEqual([note]);
    act(() => result.current.toggle(note));
    expect(result.current.selection).toEqual([]);
  });
});
