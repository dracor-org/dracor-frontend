import {
  searchFilterKeys,
  type SearchFacet,
  type SearchFacetValue,
  type SearchFilters,
  type SearchSex,
  type SearchType,
} from '../../loaders';

export const reports = [
  {name: 'concordance', label: 'Concordance'},
  {name: 'kwic', label: 'Keyword in context'},
  {name: 'aggregation', label: 'Aggregation'},
  {name: 'collocation', label: 'Collocation'},
  {name: 'timeseries', label: 'Time series'},
] as const;

export type Report = (typeof reports)[number]['name'];

export const pageSizes = [20, 50, 100] as const;

export const kwicSorts = [
  {name: 'hits', label: 'order of hits'},
  {name: 'left', label: 'word before'},
  {name: 'right', label: 'word after'},
  {name: 'author', label: 'author'},
  {name: 'title', label: 'title'},
  {name: 'year', label: 'year'},
] as const;

export type KwicSort = (typeof kwicSorts)[number]['name'];

/** Facets offered for aggregation and in the sidebar, in this order. */
export const facets: {name: SearchFacet; label: string}[] = [
  {name: 'author', label: 'Author'},
  {name: 'play', label: 'Play'},
  {name: 'decade', label: 'Decade'},
  {name: 'year', label: 'Year'},
  {name: 'speaker', label: 'Speaker'},
  {name: 'sex', label: 'Sex of speaker'},
  {name: 'type', label: 'Speech or stage direction'},
  {name: 'corpus', label: 'Corpus'},
];

/** The state of the search page, all of it in the URL. */
export interface SearchQuery extends SearchFilters {
  report?: Exclude<Report, 'concordance'>;
  offset?: number;
  limit?: (typeof pageSizes)[number];
  sort?: Exclude<KwicSort, 'hits'>;
  facet?: SearchFacet;
  interval?: 'year';
  relative?: true;
  window?: number;
}

const types = new Set<string>(['sp', 'stage']);
const sexes = new Set<string>(['FEMALE', 'MALE', 'UNKNOWN']);
const reportNames = new Set<string>(reports.map((r) => r.name));
const sortNames = new Set<string>(kwicSorts.map((s) => s.name));
const facetNames = new Set<string>(facets.map((f) => f.name));

function str(value: unknown): string | undefined {
  if (typeof value === 'number') return String(value);
  if (typeof value !== 'string') return undefined;
  return value.trim() || undefined;
}

function int(value: unknown): number | undefined {
  const n = typeof value === 'number' ? value : Number(str(value));
  return Number.isInteger(n) ? n : undefined;
}

/**
 * Read the search page's state from the URL. Unknown or malformed parameters
 * are dropped rather than sent to the API, so a mangled URL degrades to a
 * broader search instead of an error. The router keeps raw parameters next to
 * the validated ones, so callers validate again instead of reading the search
 * object directly.
 */
export function validateSearch(search: Record<string, unknown>): SearchQuery {
  const query: SearchQuery = {};
  for (const key of [
    'q',
    'corpus',
    'play',
    'author',
    'title',
    'speaker',
  ] as const) {
    const value = str(search[key]);
    if (value) query[key] = value;
  }
  const type = str(search.type);
  if (type && types.has(type)) query.type = type as SearchType;
  const sex = str(search.sex);
  if (sex && sexes.has(sex)) query.sex = sex as SearchSex;
  const yearFrom = int(search.yearFrom);
  if (yearFrom !== undefined) query.yearFrom = yearFrom;
  const yearTo = int(search.yearTo);
  if (yearTo !== undefined) query.yearTo = yearTo;

  const report = str(search.report);
  if (report && report !== 'concordance' && reportNames.has(report)) {
    query.report = report as SearchQuery['report'];
  }
  const offset = int(search.offset);
  if (offset && offset > 0) query.offset = offset;
  const limit = int(search.limit);
  if (limit === 50 || limit === 100) query.limit = limit;
  const sort = str(search.sort);
  if (sort && sort !== 'hits' && sortNames.has(sort)) {
    query.sort = sort as SearchQuery['sort'];
  }
  const facet = str(search.facet);
  if (facet && facetNames.has(facet)) query.facet = facet as SearchFacet;
  if (str(search.interval) === 'year') query.interval = 'year';
  if (search.relative === true || str(search.relative) === 'true') {
    query.relative = true;
  }
  const window = int(search.window);
  if (window && window >= 1 && window <= 10 && window !== 5) {
    query.window = window;
  }
  return query;
}

/** Just the filters of the search, for the API. */
export function filtersOf(query: SearchQuery): SearchFilters {
  const filters: SearchFilters = {};
  for (const key of searchFilterKeys) {
    if (query[key] !== undefined) {
      (filters as Record<string, unknown>)[key] = query[key];
    }
  }
  return filters;
}

/**
 * The filters a facet value stands for, to narrow the search down to it.
 * Returns undefined for values that can't be searched for (no author, no
 * sex given).
 */
export function filterForFacetValue(
  facet: SearchFacet,
  value: SearchFacetValue
): Partial<SearchFilters> | undefined {
  switch (facet) {
    case 'corpus':
      return {corpus: value.value, play: undefined, speaker: undefined};
    case 'play':
      return {corpus: value.corpus, play: value.play};
    case 'author':
      return value.value ? {author: value.value} : undefined;
    case 'year':
      return {yearFrom: Number(value.value), yearTo: Number(value.value)};
    case 'decade':
      return {
        yearFrom: Number(value.value),
        yearTo: Number(value.value) + 9,
      };
    case 'type':
      return {type: value.value as SearchType};
    case 'sex':
      return value.value ? {sex: value.value as SearchSex} : undefined;
    case 'speaker':
      return {corpus: value.corpus, play: value.play, speaker: value.value};
  }
}

/** Hits per 10,000 words, the relative frequency shown. */
export function perTenThousand(hits: number, words?: number) {
  return words ? (hits / words) * 10000 : undefined;
}

export function formatNumber(n: number, digits = 0) {
  return n.toLocaleString('en', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/** What the hits are, depending on the type filter. */
export function unitLabel(type: SearchType | undefined, n: number) {
  if (type === 'sp') return n === 1 ? 'speech' : 'speeches';
  if (type === 'stage') return n === 1 ? 'stage direction' : 'stage directions';
  return n === 1
    ? 'speech or stage direction'
    : 'speeches and stage directions';
}
