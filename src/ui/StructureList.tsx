import { useState } from 'react';
import { groupStructures, searchStructures, STRUCTURES } from '../content/content.ts';
import { appStore, useAppStore } from '../state/store.ts';
import type { StructureId } from '../state/structures.ts';

function selectStructure(id: StructureId) {
  appStore.getState().select(id);
}

function setHidden(id: StructureId, hidden: boolean) {
  appStore.getState().setHidden(id, hidden);
}

export interface StructureListViewProps {
  selectedId: StructureId | null;
  exploredIds: readonly StructureId[];
  hiddenIds: readonly StructureId[];
  /** The text in the search box; the list shows only structures that match it. */
  query?: string;
  /** Called with the new search text as the visitor types (or '' when Escape clears it). */
  onQueryChange?: (query: string) => void;
  /** Selects a structure; by default in the app store, like a click in 3D. */
  onSelect?: (id: StructureId) => void;
  /** Hides or shows a structure in the 3D view; by default in the app store. */
  onSetHidden?: (id: StructureId, hidden: boolean) => void;
}

/**
 * The list itself. It gets the state as props, so tests can pass their own state and handlers.
 * Each row has the structure's name (a button that selects it, like a click in 3D), a mark
 * once it has been explored, and a button that hides or shows it in the 3D view. A search box
 * on top filters the list by English, Latin and other names (spec §6.5).
 */
export function StructureListView({
  selectedId,
  exploredIds,
  hiddenIds,
  query = '',
  onQueryChange = () => {},
  onSelect = selectStructure,
  onSetHidden = setHidden,
}: StructureListViewProps) {
  const { ids: matches, close } = searchStructures(query);
  const searching = query.trim() !== '';
  const found = `${matches.length} ${close ? 'close ' : ''}${matches.length === 1 ? 'match' : 'matches'} found`;
  return (
    <nav className="structure-list" aria-labelledby="structure-list-title">
      <h2 id="structure-list-title">Structures</h2>
      <label className="visually-hidden" htmlFor="structure-search">
        Search structures by English or Latin name
      </label>
      <input
        id="structure-search"
        className="structure-search"
        type="search"
        placeholder="Search…"
        autoComplete="off"
        spellCheck={false}
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onQueryChange('');
        }}
      />
      <p className="visually-hidden" role="status">
        {searching && found}
      </p>
      {searching && matches.length === 0 && (
        <p className="structure-search-note">No structure matches “{query.trim()}”.</p>
      )}
      {searching && close && (
        <p className="structure-search-note">Nothing is spelled “{query.trim()}”. Did you mean:</p>
      )}
      {groupStructures(matches).map((group) => (
        <section key={group.name}>
          <h3>{group.name}</h3>
          <ul>
            {group.ids.map((id) => {
              const { name, latinName } = STRUCTURES[id];
              const explored = exploredIds.includes(id);
              const hidden = hiddenIds.includes(id);
              return (
                <li key={id} data-hidden={hidden || undefined}>
                  <button
                    type="button"
                    className="structure-list-name"
                    aria-current={selectedId === id || undefined}
                    onClick={() => onSelect(id)}
                  >
                    <span>{name}</span>
                    <span className="structure-list-latin" lang="la">
                      {latinName}
                    </span>
                  </button>
                  {explored && (
                    <span className="structure-list-explored" title="Explored">
                      <span aria-hidden="true">✓</span>
                      <span className="visually-hidden">explored</span>
                    </span>
                  )}
                  <button
                    type="button"
                    className="structure-list-toggle"
                    aria-label={`${hidden ? 'Show' : 'Hide'} ${name} in the 3D view`}
                    onClick={() => onSetHidden(id, !hidden)}
                  >
                    {hidden ? 'Show' : 'Hide'}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </nav>
  );
}

/** The structure list on the left of the page (spec §6.5, plan §5.3). */
export function StructureList() {
  const selectedId = useAppStore((s) => s.selectedId);
  const exploredIds = useAppStore((s) => s.exploredIds);
  const hiddenIds = useAppStore((s) => s.hiddenIds);
  const [query, setQuery] = useState('');
  return (
    <StructureListView
      selectedId={selectedId}
      exploredIds={exploredIds}
      hiddenIds={hiddenIds}
      query={query}
      onQueryChange={setQuery}
    />
  );
}
