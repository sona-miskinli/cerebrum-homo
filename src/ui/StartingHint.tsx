import { useAppStore } from '../state/store.ts';
import type { StructureId } from '../state/structures.ts';

/** The structure the hint suggests to start with (spec §6.6). */
export const HINT_STRUCTURE_ID: StructureId = 'hippocampus';

export interface StartingHintViewProps {
  /** Whether the hint was already closed (now or on an earlier visit). */
  dismissed: boolean;
  onSelect: (id: StructureId) => void;
  onDismiss: () => void;
}

/**
 * The hint itself, without the store, so tests can render it and press its buttons.
 * Shows nothing once it has been dismissed.
 */
export function StartingHintView({ dismissed, onSelect, onDismiss }: StartingHintViewProps) {
  if (dismissed) return null;
  return (
    <aside className="starting-hint" aria-label="Getting started">
      <p>
        Click any part of the brain to learn about it. Not sure where to start? Try the{' '}
        <button
          type="button"
          className="starting-hint-link"
          onClick={() => onSelect(HINT_STRUCTURE_ID)}
        >
          hippocampus
        </button>
        .
      </p>
      <button
        type="button"
        className="starting-hint-close"
        aria-label="Close hint"
        onClick={onDismiss}
      >
        ×
      </button>
    </aside>
  );
}

/**
 * A short hint for first-time visitors (spec §6.6), on top of the 3D view. It goes away for
 * good (saved in the browser) when closed, or as soon as any structure is selected, from the
 * hint's own link or anywhere else: by then the visitor has found out how the site works.
 */
export function StartingHint() {
  const dismissed = useAppStore((s) => s.hintDismissed);
  const select = useAppStore((s) => s.select);
  const dismissHint = useAppStore((s) => s.dismissHint);
  return <StartingHintView dismissed={dismissed} onSelect={select} onDismiss={dismissHint} />;
}
