import SearchLink from './SearchLink';
import type {SearchResult} from '../../loaders';
import {formatNumber, pageSizes, type SearchQuery} from './query';

interface Props {
  query: SearchQuery;
  result: SearchResult;
  /** Show the page size choice too (top pager only). */
  withSizes?: boolean;
}

const linkClass =
  'px-3 py-1 rounded border border-gray-300 bg-white no-underline hover:border-primary';

export default function Pager({query, result, withSizes = false}: Props) {
  const {offset, limit, totalHits, hits} = result;
  const prev = Math.max(0, offset - limit);
  const next = offset + limit;
  return (
    <nav
      aria-label="Result pages"
      className="flex flex-wrap items-center gap-2 my-3 text-sm"
    >
      {hits.length > 0 && (
        <span className="text-gray-600">
          Hits {formatNumber(offset + 1)}–{formatNumber(offset + hits.length)}{' '}
          of {formatNumber(totalHits)}
        </span>
      )}
      {offset > 0 && (
        <SearchLink
          search={{...query, offset: prev || undefined}}
          className={linkClass}
        >
          ← Previous
        </SearchLink>
      )}
      {next < totalHits && (
        <SearchLink search={{...query, offset: next}} className={linkClass}>
          Next →
        </SearchLink>
      )}
      {withSizes && (
        <span className="ml-auto flex items-center gap-1">
          <span className="text-gray-600">Per page</span>
          {pageSizes.map((size) => (
            <SearchLink
              key={size}
              search={{
                ...query,
                limit: size === 20 ? undefined : size,
                // stay on the page with the first hit shown now
                offset: Math.floor(offset / size) * size || undefined,
              }}
              aria-current={size === limit ? 'page' : undefined}
              className={`px-2 py-0.5 rounded no-underline ${
                size === limit ? 'bg-primary text-white' : 'hover:bg-gray-100'
              }`}
            >
              {size}
            </SearchLink>
          ))}
        </span>
      )}
    </nav>
  );
}
