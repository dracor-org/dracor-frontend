import SearchLink from './SearchLink';
import type {SearchFacets} from '../../loaders';
import FacetTable, {hasWords} from './FacetTable';
import {facets, formatNumber, type SearchQuery} from './query';

interface Props {
  query: SearchQuery;
  facets: SearchFacets;
}

const pill = (active: boolean) =>
  `px-2 py-0.5 rounded no-underline ${
    active ? 'bg-primary text-white' : 'hover:bg-gray-100'
  }`;

/** The hits counted by a facet, as a table with bars. */
export default function Aggregation({query, facets: data}: Props) {
  const facet = data.facet;
  const withHits = data.values.filter((v) => v.hits > 0).length;
  const relative = Boolean(query.relative) && hasWords(facet);
  return (
    <section aria-label="Aggregation" className="my-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-gray-600">Group by</span>
        {facets.map((f) => (
          <SearchLink
            key={f.name}
            search={{...query, facet: f.name === 'author' ? undefined : f.name}}
            aria-current={f.name === facet ? 'page' : undefined}
            className={pill(f.name === facet)}
          >
            {f.label}
          </SearchLink>
        ))}
      </div>
      {hasWords(facet) && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-gray-600">Show</span>
          <SearchLink
            search={{...query, relative: undefined}}
            aria-current={!relative ? 'page' : undefined}
            className={pill(!relative)}
          >
            hits
          </SearchLink>
          <SearchLink
            search={{...query, relative: true}}
            aria-current={relative ? 'page' : undefined}
            className={pill(relative)}
          >
            hits per 10,000 words
          </SearchLink>
        </div>
      )}
      <p className="my-3 text-sm text-gray-600">
        {formatNumber(withHits)} {withHits === 1 ? 'value' : 'values'} with
        hits. A hit counts for each author of a play and each speaker of a
        speech.
        {relative &&
          ' Relative frequencies are hits (speeches and stage directions) per 10,000 words of the plays in scope.'}
      </p>
      <div className="rounded border border-gray-200 bg-white px-3 py-2">
        <FacetTable
          query={query}
          facet={facet}
          values={data.values}
          relative={relative}
          wide
        />
      </div>
    </section>
  );
}
