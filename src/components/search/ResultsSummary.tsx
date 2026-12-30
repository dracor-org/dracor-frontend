import SearchLink from './SearchLink';
import type {SearchFilters} from '../../loaders';
import {formatNumber, unitLabel, type SearchQuery} from './query';

interface Props {
  query: SearchQuery;
  totalHits: number;
  plays?: number;
  authors?: number;
  exportUrl: string;
}

const sexLabels: Record<string, string> = {
  FEMALE: 'female',
  MALE: 'male',
  UNKNOWN: 'unknown',
};

/** The filters in use, each with what removing it changes. */
function filterChips(query: SearchQuery) {
  const chips: {label: string; remove: Partial<SearchFilters>}[] = [];
  if (query.corpus) {
    chips.push({
      label: `corpus: ${query.corpus}`,
      remove: {corpus: undefined, play: undefined, speaker: undefined},
    });
  }
  if (query.play) {
    chips.push({
      label: `play: ${query.play}`,
      remove: {play: undefined, speaker: undefined},
    });
  }
  if (query.author) {
    chips.push({label: `author: ${query.author}`, remove: {author: undefined}});
  }
  if (query.title) {
    chips.push({label: `title: ${query.title}`, remove: {title: undefined}});
  }
  if (query.yearFrom !== undefined || query.yearTo !== undefined) {
    const label =
      query.yearFrom === query.yearTo
        ? `year: ${query.yearFrom}`
        : `years: ${query.yearFrom ?? '…'}–${query.yearTo ?? '…'}`;
    chips.push({label, remove: {yearFrom: undefined, yearTo: undefined}});
  }
  if (query.type) {
    chips.push({
      label: query.type === 'sp' ? 'speeches only' : 'stage directions only',
      remove: {type: undefined},
    });
  }
  if (query.sex) {
    chips.push({
      label: `${sexLabels[query.sex]} speakers`,
      remove: {sex: undefined},
    });
  }
  if (query.speaker) {
    chips.push({
      label: `speaker: ${query.speaker}`,
      remove: {speaker: undefined},
    });
  }
  return chips;
}

const chipClass =
  'inline-flex items-center gap-1 rounded-full border border-primary/30 bg-white px-3 py-0.5';

export default function ResultsSummary({
  query,
  totalHits,
  plays,
  authors,
  exportUrl,
}: Props) {
  const chips = filterChips(query);
  return (
    <section
      aria-label="Results summary"
      className="my-4 rounded bg-white/70 border border-gray-200 px-4 py-3 flex flex-col gap-2"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span>Searching for</span>
        <span className={`${chipClass} font-semibold`}>{query.q}</span>
        {chips.map((chip) => (
          <span key={chip.label} className={chipClass}>
            {chip.label}
            <SearchLink
              search={{...query, ...chip.remove, offset: undefined}}
              aria-label={`Remove filter ${chip.label}`}
              className="no-underline text-gray-500 hover:text-primary"
            >
              ×
            </SearchLink>
          </span>
        ))}
        <a
          href={exportUrl}
          className="ml-auto text-sm rounded bg-primary text-white px-3 py-1 no-underline hover:opacity-90"
        >
          Export (JSON)
        </a>
      </div>
      <p className="m-0">
        <strong>{formatNumber(totalHits)}</strong>{' '}
        {unitLabel(query.type, totalHits)}
        {plays !== undefined && (
          <>
            {' '}
            in <strong>{formatNumber(plays)}</strong>{' '}
            {plays === 1 ? 'play' : 'plays'}
          </>
        )}
        {authors !== undefined && (
          <>
            {' '}
            by <strong>{formatNumber(authors)}</strong>{' '}
            {authors === 1 ? 'author' : 'authors'}
          </>
        )}
      </p>
    </section>
  );
}
