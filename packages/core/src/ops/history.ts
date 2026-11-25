/**
 * The edit history as a log (spec §13.1): each entry is an op the learner did, or an undo or
 * redo of an earlier step, with its inverse. Replaying the kinds rebuilds the undo and redo
 * stacks exactly, so history survives a reload.
 */
import type { Op } from './ops.ts';

export interface Step {
  op: Op;
  inverse: Op;
}

export interface LogEntry extends Step {
  seq: number;
  kind: 'do' | 'undo' | 'redo';
}

export interface History {
  past: Step[];
  future: Step[];
}

/** Rebuilds the stacks from a log in `seq` order. `limit` keeps only the newest undo steps. */
export function historyFromLog(log: LogEntry[], limit = 200): History {
  let past: Step[] = [];
  let future: Step[] = [];
  for (const e of [...log].sort((a, b) => a.seq - b.seq)) {
    const step = { op: e.op, inverse: e.inverse };
    if (e.kind === 'do') {
      past.push(step);
      future = [];
    } else if (e.kind === 'undo') {
      const s = past.pop();
      if (s) future.unshift(s);
    } else {
      const s = future.shift();
      if (s) past.push(s);
    }
  }
  if (past.length > limit) past = past.slice(-limit);
  return { past, future };
}
