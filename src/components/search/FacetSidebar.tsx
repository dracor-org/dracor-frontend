import {useEffect, useState} from 'react';
import {
  fetchSearchFacets,
  type SearchFacet,
  type SearchFacets,
  type SearchResponse,
} from '../../loaders';
import FacetTable, {hasWords} from './FacetTable';
import {facets, filtersOf, type SearchQuery} from './query';

/** Frequencies of the hits by a facet, loaded on demand next to the hits. */
export default function FacetSidebar({query}: {query: SearchQuery}) {
  const [facet, setFacet] = useState<SearchFacet>();
  const [relative, setRelative] = useState(false);
  // The response with what it was loaded for, so a stale one isn't shown.
  const [loaded, setLoaded] = useState<{
    key: string;
    response: SearchResponse<SearchFacets>;
  }>();
  const filtersKey = JSON.stringify(filtersOf(query));
  const key = `${facet}\u0000${filtersKey}`;

  useEffect(() => {
    if (!facet) return;
    let current = true;
    const done = (response: SearchResponse<SearchFacets>) => {
      if (current) setLoaded({key, response});
    };
    fetchSearchFacets(JSON.parse(filtersKey), facet, 100)
      .then(done)
      .catch((error: Error) => done({error: error.message}));
    return () => {
      current = false;
    };
  }, [facet, filtersKey, key]);

  const response = loaded?.key === key ? loaded.response : undefined;
  const label = facets.find((f) => f.name === facet)?.label;

  return (
    <aside
      aria-label="Frequencies"
      className="self-start rounded border border-gray-200 bg-white lg:sticky lg:top-2"
    >
      <label className="flex items-center gap-2 rounded-t bg-primary px-3 py-2 text-sm text-white">
        <span className="font-semibold">Frequency by</span>
        <select
          value={facet ?? ''}
          onChange={(e) =>
            setFacet((e.target.value || undefined) as SearchFacet | undefined)
          }
          className="flex-1 rounded bg-white px-1 py-0.5 text-primary"
        >
          <option value="">choose…</option>
          {facets.map((f) => (
            <option key={f.name} value={f.name}>
              {f.label}
            </option>
          ))}
        </select>
      </label>
      {facet && hasWords(facet) && (
        <div className="flex text-xs">
          {[false, true].map((rel) => (
            <button
              key={String(rel)}
              type="button"
              aria-pressed={relative === rel}
              onClick={() => setRelative(rel)}
              className={`flex-1 border-b-2 px-2 py-1 ${
                relative === rel
                  ? 'border-primary font-semibold'
                  : 'border-gray-200'
              }`}
            >
              {rel ? 'Per 10,000 words' : 'Hits'}
            </button>
          ))}
        </div>
      )}
      {facet && (
        <section
          aria-label={`Frequency by ${label}`}
          className="max-h-[70vh] overflow-y-auto px-3 py-2"
        >
          {!response && <p className="text-sm text-gray-500">Loading…</p>}
          {response?.error && (
            <p role="alert" className="text-sm text-red-700">
              {response.error}
            </p>
          )}
          {response?.data && (
            <>
              {response.data.values.length >= 100 &&
                !['year', 'decade'].includes(facet) && (
                  <p className="mb-1 text-xs text-gray-500">Top 100</p>
                )}
              <FacetTable
                query={query}
                facet={facet}
                values={response.data.values}
                relative={relative}
                report={query.report}
              />
            </>
          )}
        </section>
      )}
      {!facet && (
        <p className="m-0 px-3 py-2 text-sm text-gray-600">
          Count the hits by author, play, decade, speaker and more, and narrow
          the search down to one of them.
        </p>
      )}
    </aside>
  );
}
