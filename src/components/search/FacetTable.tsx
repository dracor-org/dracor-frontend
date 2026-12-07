import SearchLink from './SearchLink';
import type {SearchFacet, SearchFacetValue} from '../../loaders';
import {
  filterForFacetValue,
  formatNumber,
  perTenThousand,
  type SearchQuery,
} from './query';

interface Props {
  query: SearchQuery;
  facet: SearchFacet;
  values: SearchFacetValue[];
  relative: boolean;
  /** Full width with bars (aggregation) or compact (sidebar). */
  wide?: boolean;
  /** Report to show after narrowing the search down to a value. */
  report?: SearchQuery['report'];
}

/** Whether a facet's values have word counts for relative frequencies. */
export function hasWords(facet: SearchFacet) {
  return ['corpus', 'play', 'author', 'year', 'decade'].includes(facet);
}

function label(facet: SearchFacet, v: SearchFacetValue) {
  if (facet === 'play') {
    const details = [v.authors?.[0], v.yearNormalized].filter(Boolean);
    return details.length ? `${v.label} (${details.join(', ')})` : v.label;
  }
  if (facet === 'speaker') return `${v.label} · ${v.title}`;
  if (facet === 'sex' && v.value) return v.label.toLowerCase();
  return v.label;
}

export default function FacetTable({
  query,
  facet,
  values,
  relative,
  wide = false,
  report,
}: Props) {
  const rows = values
    .filter((v) => v.hits > 0)
    .map((v) => ({
      v,
      rel: perTenThousand(v.hits, v.words),
    }));
  const useRelative = relative && hasWords(facet);
  if (useRelative) rows.sort((a, b) => (b.rel ?? 0) - (a.rel ?? 0));
  const max = Math.max(
    ...rows.map((r) => (useRelative ? (r.rel ?? 0) : r.v.hits)),
    1
  );

  if (rows.length === 0) return <p className="text-sm">No hits.</p>;

  return (
    <table className={`w-full text-sm ${wide ? '' : 'table-fixed'}`}>
      <thead className="sr-only">
        <tr>
          <th>Value</th>
          <th>{useRelative ? 'Hits per 10,000 words' : 'Hits'}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({v, rel}) => {
          const filter = filterForFacetValue(facet, v);
          const amount = useRelative ? (rel ?? 0) : v.hits;
          const text = label(facet, v);
          return (
            <tr
              key={`${v.corpus ?? ''}/${v.play ?? ''}/${v.value}`}
              className="border-b border-gray-100 align-middle"
            >
              <td className={`py-1 pr-2 ${wide ? 'w-1/3' : 'truncate'}`}>
                {filter ? (
                  <SearchLink
                    search={{
                      ...query,
                      ...filter,
                      report,
                      offset: undefined,
                    }}
                    title={`Show the hits of ${text}`}
                  >
                    {text}
                  </SearchLink>
                ) : (
                  <span title={text}>{text}</span>
                )}
              </td>
              {wide && (
                <td className="py-1 pr-2" aria-hidden="true">
                  <div
                    className="h-3 rounded-sm bg-secondary-200/70"
                    style={{width: `${(amount / max) * 100}%`}}
                  />
                </td>
              )}
              <td className="w-24 py-1 text-right tabular-nums">
                <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-white">
                  {useRelative
                    ? formatNumber(rel ?? 0, 2)
                    : formatNumber(v.hits)}
                </span>
                {wide && useRelative && (
                  <span className="block text-xs text-gray-500">
                    {formatNumber(v.hits)} in {formatNumber(v.words ?? 0)} words
                  </span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
