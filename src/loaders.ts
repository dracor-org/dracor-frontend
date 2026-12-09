import {apiUrl as configuredApiUrl} from './config';
import type {ApiInfo, Play, PlayMetrics, Sitemap} from './types';

// In dev without VITE_DRACOR_API the app relies on the Vite proxy at /api/v1.
export const apiUrl = configuredApiUrl || '/api/v1';

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, {
    headers: {Accept: 'application/json'},
  });
  if (!response.ok) {
    throw new ApiError(
      response.status,
      `${response.status} ${response.statusText}`
    );
  }
  return (await response.json()) as T;
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

export function fetchApiInfo(): Promise<ApiInfo> {
  return apiGet<ApiInfo>('/info');
}

export interface CorpusListEntry {
  name: string;
  title: string;
  acronym?: string;
  repository?: string;
  commit?: string;
  metrics?: {
    plays: number;
    characters: number;
    male: number;
    female: number;
    text: number;
    sp: number;
    stage: number;
    wordcount: {
      text: number;
      sp: number;
      stage: number;
    };
    updated: string;
  };
}

export function fetchCorpora(
  includeMetrics = false
): Promise<CorpusListEntry[]> {
  return apiGet<CorpusListEntry[]>(
    includeMetrics ? '/corpora?include=metrics' : '/corpora'
  );
}

export interface CorpusDetail {
  name: string;
  title: string;
  acronym?: string;
  description?: string;
  repository?: string;
  commit?: string;
  licence?: string;
  licenceUrl?: string;
  plays: PlayListEntry[];
}

export interface PlayListEntry {
  id: string;
  name: string;
  title: string;
  subtitle?: string;
  authors?: {name: string}[];
  editors?: {name: string; role?: string}[];
  yearNormalized?: number | null;
  yearWritten?: string | null;
  yearPremiered?: string | null;
  yearPrinted?: string | null;
  networkSize?: number | string;
  wikidataId?: string;
  // Derived on the client — kept because existing CorpusIndex reads them.
  authorNames?: string;
  translators?: {name: string; role?: string}[];
  translatorNames?: string;
}

export async function fetchCorpus(corpusId: string): Promise<CorpusDetail> {
  const corpus = await apiGet<CorpusDetail>(`/corpora/${corpusId}`);
  corpus.plays.forEach((p) => {
    p.networkSize = Number.parseInt(String(p.networkSize ?? 0), 10) || 0;
    if (p.authors) {
      p.authorNames = p.authors.map((a) => a.name).join(' · ');
    } else {
      p.authors = [];
      p.authorNames = 'Anonymous';
    }
    p.translators = (p.editors || []).filter((e) => e.role === 'translator');
    p.translatorNames = p.translators.map((t) => t.name).join(' · ');
  });
  return corpus;
}

export function fetchPlay(corpusId: string, playId: string): Promise<Play> {
  return apiGet<Play>(`/corpora/${corpusId}/plays/${playId}`);
}

export function fetchPlayMetrics(
  corpusId: string,
  playId: string
): Promise<PlayMetrics> {
  return apiGet<PlayMetrics>(`/corpora/${corpusId}/plays/${playId}/metrics`);
}

export type SearchType = 'sp' | 'stage';
export type SearchSex = 'FEMALE' | 'MALE' | 'UNKNOWN';

/** The filters of a full-text search, as the API takes them. */
export interface SearchFilters {
  q?: string;
  corpus?: string;
  play?: string;
  type?: SearchType;
  sex?: SearchSex;
  author?: string;
  title?: string;
  yearFrom?: number;
  yearTo?: number;
  speaker?: string;
}

export const searchFilterKeys = [
  'q',
  'corpus',
  'play',
  'type',
  'sex',
  'author',
  'title',
  'yearFrom',
  'yearTo',
  'speaker',
] as const satisfies readonly (keyof SearchFilters)[];

export interface SearchOccurrence {
  left: string;
  match: string;
  right: string;
}

export interface SearchSpeaker {
  id?: string;
  name?: string;
  sex?: string;
}

export interface SearchHit {
  corpus: string;
  play: string;
  id: string;
  uri: string;
  title: string;
  authors: {name: string; wikidataId?: string}[];
  yearNormalized?: number | null;
  commit?: string;
  licence?: string;
  licenceUrl?: string;
  type: SearchType;
  ref: string;
  citeType: string;
  segments: {type?: string; head?: string}[];
  speakers?: SearchSpeaker[];
  navigation: string;
  document: string;
  kwic: SearchOccurrence[];
}

export interface SearchCorpusState {
  name: string;
  uri: string;
  commit?: string;
  licence?: string;
  licenceUrl?: string;
}

export interface SearchResult {
  totalHits: number;
  plays: number;
  authors: number;
  offset: number;
  limit: number;
  corpora: SearchCorpusState[];
  hits: SearchHit[];
}

export type SearchFacet =
  'corpus' | 'play' | 'author' | 'year' | 'decade' | 'type' | 'sex' | 'speaker';

export interface SearchFacetValue {
  value: string;
  label: string;
  hits: number;
  words?: number;
  corpus?: string;
  play?: string;
  id?: string;
  title?: string;
  authors?: string[];
  yearNormalized?: number | null;
  sex?: string;
}

export interface SearchFacets {
  facet: SearchFacet;
  totalHits: number;
  values: SearchFacetValue[];
}

export interface SearchCollocations {
  totalHits: number;
  sampledHits: number;
  window: number;
  collocates: {word: string; count: number; score: number}[];
}

/** A response of the search API, or the message of a rejected request. */
export interface SearchResponse<T> {
  data?: T;
  error?: string;
}

/** The URL of a search API endpoint for the filters and further parameters. */
export function searchUrl(
  path: '' | '/facets' | '/collocations',
  filters: SearchFilters,
  extra: Record<string, string | number | undefined> = {}
): string {
  const params = new URLSearchParams();
  for (const key of searchFilterKeys) {
    const value = filters[key];
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  for (const [key, value] of Object.entries(extra)) {
    if (value !== undefined) params.set(key, String(value));
  }
  return `${apiUrl}/search${path}?${params}`;
}

/**
 * Get a search API URL. A request the API rejects (Lucene syntax, bad
 * filter, unknown corpus or play) comes back as `{error}` with the API's
 * message, so the page can show it next to the form instead of failing the
 * route.
 */
export async function fetchSearchApi<T>(
  url: string
): Promise<SearchResponse<T>> {
  const response = await fetch(url, {headers: {Accept: 'application/json'}});
  if (response.status === 400 || response.status === 404) {
    const body = (await response.json().catch(() => ({}))) as {
      error?: string;
    };
    return {error: body.error || `${response.status} ${response.statusText}`};
  }
  if (!response.ok) {
    throw new ApiError(
      response.status,
      `${response.status} ${response.statusText}`
    );
  }
  return {data: (await response.json()) as T};
}

export function fetchSearch(
  filters: SearchFilters,
  offset = 0,
  limit = 20
): Promise<SearchResponse<SearchResult>> {
  return fetchSearchApi<SearchResult>(
    searchUrl('', filters, {limit, offset: offset || undefined})
  );
}

export function fetchSearchFacets(
  filters: SearchFilters,
  facet: SearchFacet,
  limit?: number
): Promise<SearchResponse<SearchFacets>> {
  return fetchSearchApi<SearchFacets>(
    searchUrl('/facets', filters, {facet, limit})
  );
}

export function fetchSearchCollocations(
  filters: SearchFilters,
  window: number
): Promise<SearchResponse<SearchCollocations>> {
  return fetchSearchApi<SearchCollocations>(
    searchUrl('/collocations', filters, {window})
  );
}

/** URL of the TEI of a CitableUnit from the DTS Document endpoint. */
export function dtsDocumentUrl(resource: string, ref: string): string {
  const params = new URLSearchParams({resource, ref});
  return `${apiUrl}/dts/document?${params}`;
}

export interface WikidataAuthorInfo {
  name?: string;
  birthDate?: string;
  birthPlace?: string;
  deathDate?: string;
  deathPlace?: string;
  imageUrl?: string;
}

export async function fetchWikidataAuthor(
  id: string
): Promise<WikidataAuthorInfo | null> {
  try {
    return await apiGet<WikidataAuthorInfo>(`/wikidata/author/${id}`);
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export async function fetchSitemap(url: string): Promise<Sitemap> {
  const response = await fetch(url, {
    headers: {Accept: 'application/json'},
  });
  if (!response.ok) {
    throw new ApiError(
      response.status,
      `Sitemap fetch failed: ${response.status}`
    );
  }
  return (await response.json()) as Sitemap;
}
