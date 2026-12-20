import { useAppStore } from '../state/store.ts';
import { STRUCTURE_IDS } from '../state/structures.ts';

export interface ProgressViewProps {
  /** How many structures the visitor has opened. */
  explored: number;
  /** How many structures there are. */
  total: number;
}

/** The indicator itself, without the store, so tests can render it. */
export function ProgressView({ explored, total }: ProgressViewProps) {
  return (
    <p className="progress" aria-live="polite">
      You&rsquo;ve explored {explored} of {total} structures
    </p>
  );
}

/**
 * "You've explored X of 9 structures" in the header (spec §6.7). The explored structures are
 * saved in the browser by the store, so the count survives a page reload. Screen readers
 * hear the new count when it changes.
 */
export function Progress() {
  const explored = useAppStore((s) => s.exploredIds.length);
  return <ProgressView explored={explored} total={STRUCTURE_IDS.length} />;
}
