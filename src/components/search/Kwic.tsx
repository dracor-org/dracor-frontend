import {useMemo} from 'react';
import SearchLink from './SearchLink';
import type {SearchHit, SearchOccurrence, SearchResult} from '../../loaders';
import Pager from './Pager';
import {authorNames, PassageLink, speakerLabel, segmentLabel} from './hits';
import {kwicSorts, unitLabel, type KwicSort, type SearchQuery} from './query';

interface Props {
  query: SearchQuery;
  result: SearchResult;
}

interface Row {
  n: number;
  hit: SearchHit;
  occurrence: SearchOccurrence;
}

const collator = new Intl.Collator(undefined, {sensitivity: 'base'});

function words(text: string) {
  return text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

/** Sort keys: the words next to the match outward, or play metadata. */
function sortKey(row: Row, sort: KwicSort): string[] {
  switch (sort) {
    case 'left':
      return words(row.occurrence.left).reverse();
    case 'right':
      return words(row.occurrence.right);
    case 'author':
      return [authorNames(row.hit), row.hit.title];
    case 'title':
      return [row.hit.title];
    case 'year':
      return [String(row.hit.yearNormalized ?? 9999).padStart(5, '0')];
    default:
      return [];
  }
}

function compare(a: string[], b: string[]) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] === undefined) return -1;
    if (b[i] === undefined) return 1;
    const c = collator.compare(a[i], b[i]);
    if (c) return c;
  }
  return 0;
}

export default function Kwic({query, result}: Props) {
  const sort = query.sort ?? 'hits';
  const rows = useMemo(() => {
    const all: Row[] = result.hits.flatMap((hit, i) =>
      hit.kwic.map((occurrence) => ({
        n: result.offset + i + 1,
        hit,
        occurrence,
      }))
    );
    if (sort === 'hits') return all;
    // a stable sort keeps the order of hits among equal keys
    return all
      .map((row) => ({row, key: sortKey(row, sort)}))
      .sort((a, b) => compare(a.key, b.key))
      .map(({row}) => row);
  }, [result, sort]);

  if (result.totalHits === 0) {
    return <p className="my-4">No {unitLabel(query.type, 2)} found.</p>;
  }

  return (
    <section aria-label="Search results">
      <Pager query={query} result={result} withSizes />
      <div className="flex flex-wrap items-center gap-2 text-sm mb-2">
        <span className="text-gray-600">Sort by</span>
        {kwicSorts.map(({name, label}) => (
          <SearchLink
            key={name}
            search={{...query, sort: name === 'hits' ? undefined : name}}
            aria-current={name === sort ? 'page' : undefined}
            className={`px-2 py-0.5 rounded no-underline ${
              name === sort ? 'bg-primary text-white' : 'hover:bg-gray-100'
            }`}
          >
            {label}
          </SearchLink>
        ))}
        {sort !== 'hits' && (
          <span className="text-gray-500">(the hits on this page)</span>
        )}
      </div>
      <div className="overflow-x-auto rounded border border-gray-200 bg-white">
        {/* Auto layout sizes the match column to the longest match, so the
            matches line up; the contexts share the rest and are cut. */}
        <table aria-label="Keywords in context" className="w-full">
          <tbody>
            {rows.map(({n, hit, occurrence: o}) => (
              <tr
                key={`${n}\u0000${o.left}\u0000${o.match}\u0000${o.right}`}
                className="border-b border-gray-100 align-middle hover:bg-neutral-100"
              >
                <td className="w-12 min-w-12 whitespace-nowrap px-2 py-1 text-right text-xs text-gray-500">
                  {n}.
                </td>
                <td
                  className="w-48 max-w-48 truncate px-2 py-1 text-xs text-gray-700"
                  title={`${authorNames(hit)}: ${hit.title}${
                    hit.yearNormalized ? ` (${hit.yearNormalized})` : ''
                  } · ${segmentLabel(hit)} · ${speakerLabel(hit)}`}
                >
                  <span className="font-semibold">
                    {hit.authors[0]?.name.split(',')[0] ?? 'Anonymous'}
                  </span>
                  {', '}
                  <span className="italic">{hit.title}</span>
                </td>
                {/* rtl keeps the end of the left context, next to the match,
                    visible when it overflows */}
                <td className="w-1/2 max-w-0 overflow-hidden text-ellipsis whitespace-nowrap py-1 pl-2 text-right font-serif [direction:rtl]">
                  <span dir="ltr">{o.left}</span>
                </td>
                <td className="whitespace-nowrap px-1 py-1 font-serif">
                  <PassageLink hit={hit} className="no-underline">
                    <mark className="search-hit">{o.match}</mark>
                  </PassageLink>
                </td>
                <td className="w-1/2 max-w-0 overflow-hidden text-ellipsis whitespace-nowrap py-1 pr-2 font-serif">
                  {o.right}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager query={query} result={result} />
    </section>
  );
}
