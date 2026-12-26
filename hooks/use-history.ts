"use client";

import { useCallback, useRef, useState } from "react";

export type HistoryState<T> = {
  /** The current value */
  present: T;
  /**
   * Push a new state snapshot, clearing the redo stack.
   * Accepts either a value or a function updater `(current: T) => T`
   * (mirrors React's setState signature to avoid stale closures).
   * The updater runs before `push` returns, which returns whether the value
   * changed.
   */
  push: (next: T | ((current: T) => T)) => boolean;
  /** Replace the present snapshot without recording a new history entry */
  replace: (next: T | ((current: T) => T)) => void;
  /** Undo to the previous snapshot. Returns false when there is none. */
  undo: () => boolean;
  /** Redo to the next snapshot. Returns false when there is none. */
  redo: () => boolean;
  /** Whether undo is available */
  canUndo: boolean;
  /** Whether redo is available */
  canRedo: boolean;
  /** Reset to a fresh initial state, clearing all history */
  reset: (initial: T) => void;
};

const MAX_HISTORY = 50;

/**
 * A generic undo/redo history hook.
 *
 * Maintains a past[], present, and future[] stack. `push` records a new
 * snapshot (supports functional updaters to avoid stale closures) and clears
 * the redo stack. `undo`/`redo` travel through history. `reset` wipes history.
 *
 * Every change is computed straight away from `presentRef`, the latest value,
 * and only then handed to React. Computing it inside a setState updater
 * instead is unreliable: React often runs the updater later, during the next
 * render, so a caller checking right after `push` couldn't tell whether
 * anything changed (and an edit went unsaved). Updaters are also meant to be
 * pure, which changing the stacks inside them was not.
 *
 * All returned functions are stable (empty useCallback deps) — safe to put in
 * useEffect/useCallback dependency arrays without causing re-render loops.
 */
export function useHistory<T>(initialValue: T): HistoryState<T> {
  const pastRef = useRef<T[]>([]);
  const futureRef = useRef<T[]>([]);
  const presentRef = useRef<T>(initialValue);
  const [present, setPresent] = useState<T>(initialValue);

  const commit = useCallback((value: T) => {
    presentRef.current = value;
    setPresent(value);
  }, []);

  const push = useCallback(
    (next: T | ((current: T) => T)) => {
      const current = presentRef.current;
      const nextValue = typeof next === "function" ? (next as (c: T) => T)(current) : next;
      if (nextValue === current) return false;
      pastRef.current = [...pastRef.current, current].slice(-MAX_HISTORY);
      futureRef.current = [];
      commit(nextValue);
      return true;
    },
    [commit],
  );

  const replace = useCallback(
    (next: T | ((current: T) => T)) => {
      const current = presentRef.current;
      commit(typeof next === "function" ? (next as (c: T) => T)(current) : next);
    },
    [commit],
  );

  const undo = useCallback(() => {
    const past = pastRef.current;
    if (past.length === 0) return false;
    const previous = past[past.length - 1];
    pastRef.current = past.slice(0, -1);
    futureRef.current = [presentRef.current, ...futureRef.current].slice(0, MAX_HISTORY);
    commit(previous);
    return true;
  }, [commit]);

  const redo = useCallback(() => {
    const future = futureRef.current;
    if (future.length === 0) return false;
    const next = future[0];
    futureRef.current = future.slice(1);
    pastRef.current = [...pastRef.current, presentRef.current].slice(-MAX_HISTORY);
    commit(next);
    return true;
  }, [commit]);

  const reset = useCallback(
    (initial: T) => {
      pastRef.current = [];
      futureRef.current = [];
      commit(initial);
    },
    [commit],
  );

  return {
    present,
    push,
    replace,
    undo,
    redo,
    canUndo: pastRef.current.length > 0,
    canRedo: futureRef.current.length > 0,
    reset,
  };
}
