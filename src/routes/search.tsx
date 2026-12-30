import {createFileRoute} from '@tanstack/react-router';
import {
  fetchSearch,
  fetchSearchCollocations,
  fetchSearchFacets,
  type SearchCollocations,
  type SearchFacet,
  type SearchFacets,
  type SearchFilters,
  type SearchResponse,
  type SearchResult,
} from '../loaders';
import {
  filtersOf,
  validateSearch,
  type SearchQuery,
} from '../components/search/query';
import Search from '../components/search/Search';

export interface SearchData {
  result?: SearchResponse<SearchResult>;
  facets?: SearchResponse<SearchFacets>;
  collocations?: SearchResponse<SearchCollocations>;
}

type Deps =
  | {report: 'hits'; filters: SearchFilters; offset: number; limit: number}
  | {report: 'facets'; filters: SearchFilters; facet: SearchFacet}
  | {report: 'collocation'; filters: SearchFilters; window: number};

/**
 * The parameters the current report is loaded with. Display options (KWIC
 * sorting, relative frequencies) are left out, so changing them doesn't
 * reload.
 */
function depsOf(query: SearchQuery): Deps {
  const filters = filtersOf(query);
  switch (query.report) {
    case 'aggregation':
      return {report: 'facets', filters, facet: query.facet ?? 'author'};
    case 'timeseries':
      return {
        report: 'facets',
        filters,
        facet: query.interval === 'year' ? 'year' : 'decade',
      };
    case 'collocation':
      return {report: 'collocation', filters, window: query.window ?? 5};
    default:
      return {
        report: 'hits',
        filters,
        offset: query.offset ?? 0,
        limit: query.limit ?? 20,
      };
  }
}

export const Route = createFileRoute('/search')({
  validateSearch,
  loaderDeps: ({search}) => depsOf(validateSearch(search)),
  loader: async ({deps}): Promise<SearchData> => {
    if (!deps.filters.q) return {};
    switch (deps.report) {
      case 'facets':
        return {
          facets: await fetchSearchFacets(deps.filters, deps.facet, 1000),
        };
      case 'collocation':
        return {
          collocations: await fetchSearchCollocations(
            deps.filters,
            deps.window
          ),
        };
      default:
        return {
          result: await fetchSearch(deps.filters, deps.offset, deps.limit),
        };
    }
  },
  component: SearchRoute,
});

function SearchRoute() {
  const query = validateSearch(Route.useSearch());
  const navigate = Route.useNavigate();
  const data = Route.useLoaderData();
  return (
    <Search
      query={query}
      data={data}
      onNavigate={(next) => navigate({search: next})}
    />
  );
}
