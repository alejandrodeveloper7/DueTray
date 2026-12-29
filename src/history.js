// Undo and redo with text snapshots. Pure.
export function createHistory(limit = 100) {
  let past = [], future = [];
  return {
    /** Remember how things were before a change. */
    push(before) { past.push(before); if (past.length > limit) past.shift(); future = []; },
    /** Each returns the snapshot to go to, or null. `current` is how things are. */
    undo(current) { if (!past.length) return null; future.push(current); return past.pop(); },
    redo(current) { if (!future.length) return null; past.push(current); return future.pop(); },
    get canUndo() { return past.length > 0; },
  };
}
