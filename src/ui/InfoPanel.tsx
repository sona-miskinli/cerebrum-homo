import { useEffect, useRef } from 'react';
import { OVERVIEW, STRUCTURES, structureName } from '../content/content.ts';
import type { Evidence, Overview, Source, Structure } from '../content/schema.ts';
import { appStore, useAppStore } from '../state/store.ts';
import { isStructureId, type StructureId } from '../state/structures.ts';
import { EvidenceLabel } from './EvidenceLabel.tsx';
import { Markdown } from './Markdown.tsx';

/** One statement with its evidence: an `involvedIn` item, or an overview `claim`. */
interface ClaimItem {
  text: string;
  evidence: Evidence;
  sourceIds: string[];
}

/**
 * Page-wide unique anchor for a source, so "Sources: 1, 3" under a claim can link to it.
 * `entry` is the structure id, or `overview`.
 */
function sourceAnchor(entry: string, sourceId: string) {
  return `source-${entry}-${sourceId}`;
}

/** Statements with their evidence labels and numbered links to the sources below. */
function ClaimList({
  entry,
  items,
  sources,
}: {
  entry: string;
  items: ClaimItem[];
  sources: Source[];
}) {
  const number = (sourceId: string) => sources.findIndex((source) => source.id === sourceId) + 1;

  return (
    <ul className="claim-list">
      {items.map((item, index) => (
        <li key={index}>
          <p>
            <Markdown text={item.text} />
          </p>
          <p className="claim-meta">
            <EvidenceLabel level={item.evidence} />
            <span className="claim-sources">
              {item.sourceIds.length === 1 ? 'Source' : 'Sources'}{' '}
              {item.sourceIds.map((sourceId, i) => (
                <span key={sourceId}>
                  {i > 0 && ', '}
                  <a href={`#${sourceAnchor(entry, sourceId)}`}>{number(sourceId)}</a>
                </span>
              ))}
            </span>
          </p>
        </li>
      ))}
    </ul>
  );
}

/** The numbered source list. Links open in a new tab, so the visitor keeps their place. */
function SourceList({ entry, sources }: { entry: string; sources: Source[] }) {
  return (
    <ol className="source-list">
      {sources.map((source) => (
        <li key={source.id} id={sourceAnchor(entry, source.id)}>
          {source.citation}
          {source.url && (
            <>
              {' '}
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.url.replace(/^https?:\/\//, '')}
              </a>
            </>
          )}
        </li>
      ))}
    </ol>
  );
}

/** Name, Latin name and (if any) other names. */
function InfoHeader({
  name,
  latinName,
  altNames,
}: {
  name: string;
  latinName: string;
  altNames?: string[];
}) {
  return (
    <header className="info-header">
      <h2 id="info-title">{name}</h2>
      <p className="info-latin" lang="la">
        {latinName}
      </p>
      {altNames && altNames.length > 0 && (
        <p className="info-alt">Also called: {altNames.join(', ')}</p>
      )}
    </header>
  );
}

/** Selects a structure the same way a click in the 3D view does (plan §5.1). */
function selectStructure(id: StructureId) {
  appStore.getState().select(id);
}

/**
 * Everything spec §6.3 asks for about one structure. Clicking a related structure calls
 * `onSelect`, which selects it in the app; tests pass their own.
 */
export function StructureInfo({
  structure,
  onSelect = selectStructure,
}: {
  structure: Structure;
  onSelect?: (id: StructureId) => void;
}) {
  const related = structure.relatedStructures.filter(isStructureId);

  return (
    <article className="info">
      <InfoHeader
        name={structure.name}
        latinName={structure.latinName}
        altNames={structure.altNames}
      />
      <p className="info-summary">
        <Markdown text={structure.summary} />
      </p>

      <section>
        <h3>Involved in</h3>
        <ClaimList
          entry={structure.id}
          items={structure.involvedIn.map((item) => ({ ...item, text: item.function }))}
          sources={structure.sources}
        />
      </section>

      {related.length > 0 && (
        <section>
          <h3>Works closely with</h3>
          <ul className="related-list">
            {related.map((id) => (
              <li key={id}>
                <button type="button" onClick={() => onSelect(id)}>
                  {structureName(id)}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h3>What we don't know</h3>
        <p>
          <Markdown text={structure.unknowns} />
        </p>
      </section>

      <section>
        <h3>Sources</h3>
        <SourceList entry={structure.id} sources={structure.sources} />
      </section>
    </article>
  );
}

/** The whole-brain overview, shown when nothing is selected (spec §7.1, §7.3). */
export function OverviewInfo({ overview }: { overview: Overview }) {
  return (
    <article className="info">
      <InfoHeader name={overview.name} latinName={overview.latinName} />
      <p className="info-summary">
        <Markdown text={overview.summary} />
      </p>

      <section>
        <h3>Facts and myths</h3>
        <ClaimList
          entry="overview"
          items={overview.claims.map((claim) => ({ ...claim, text: claim.claim }))}
          sources={overview.sources}
        />
      </section>

      <section>
        <h3>What we don't know</h3>
        <p>
          <Markdown text={overview.unknowns} />
        </p>
      </section>

      <section>
        <h3>Sources</h3>
        <SourceList entry="overview" sources={overview.sources} />
      </section>
    </article>
  );
}

/**
 * The panel on the right (spec §6.3, plan §5.3): the selected structure, or the whole-brain
 * overview when nothing is selected. It scrolls back to the top whenever the selection changes.
 */
export function InfoPanel() {
  const selectedId = useAppStore((s) => s.selectedId);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    panel.current?.scrollTo({ top: 0 });
  }, [selectedId]);

  return (
    <aside className="info-panel" ref={panel} aria-labelledby="info-title">
      {selectedId ? (
        <>
          <button
            type="button"
            className="info-back"
            onClick={() => appStore.getState().select(null)}
          >
            ← The whole brain
          </button>
          <StructureInfo structure={STRUCTURES[selectedId]} />
        </>
      ) : (
        <OverviewInfo overview={OVERVIEW} />
      )}
    </aside>
  );
}
