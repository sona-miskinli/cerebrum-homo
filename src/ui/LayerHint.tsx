import { useAppStore } from '../state/store.ts';
import { HintBox } from './HintBox.tsx';

export interface LayerHintViewProps {
  /** The outer brain's opacity: 1 = solid. */
  cortexOpacity: number;
  /** Whether the hint was closed, or the visitor already chose Solid (now or on an earlier visit). */
  dismissed: boolean;
  onDismiss: () => void;
}

/** The hint itself, without the store, so tests can render it and press its button. */
export function LayerHintView({ cortexOpacity, dismissed, onDismiss }: LayerHintViewProps) {
  if (dismissed || cortexOpacity === 1) return null;
  const mode = cortexOpacity === 0 ? 'hidden' : 'see-through';
  return (
    <HintBox className="layer-hint" label="Outer brain hint" onDismiss={onDismiss}>
      The lobes can't be clicked while the outer brain is {mode}. Choose <strong>Solid</strong>{' '}
      below to click them again.
    </HintBox>
  );
}

/**
 * While the outer brain is see-through or hidden, only the structures inside it can be clicked
 * (plan §5.2). Selecting a deep structure fades it on its own, so this hint, just above the
 * layer control, tells the visitor how to get the lobes back (spec §6.6). It goes away while
 * the outer brain is solid, and for good (saved in the browser) once closed or once the
 * visitor has chosen Solid themselves.
 */
export function LayerHint() {
  const cortexOpacity = useAppStore((s) => s.cortexOpacity);
  const dismissed = useAppStore((s) => s.layerHintDismissed);
  const dismissLayerHint = useAppStore((s) => s.dismissLayerHint);
  return (
    <LayerHintView
      cortexOpacity={cortexOpacity}
      dismissed={dismissed}
      onDismiss={dismissLayerHint}
    />
  );
}
