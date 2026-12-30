import SearchLink from './SearchLink';
import type {SearchCollocations} from '../../loaders';
import {formatNumber, type SearchQuery} from './query';

interface Props {
  query: SearchQuery;
  collocations: SearchCollocations;
}

/**
 * The query for the hits of a collocate: the two words near each other for a
 * single-word query, otherwise both in the same speech or stage direction.
 */
export function collocateQuery(q: string, word: string, window: number) {
  return /^[\p{L}\p{N}]+$/u.test(q)
    ? `"${q} ${word}"~${window}`
    : `(${q}) AND ${word}`;
}

/** Words near the query, as a cloud and a table. */
export default function Collocations({query, collocations: data}: Props) {
  const window = data.window;
  const top = data.collocates;
  const max = Math.max(...top.map((c) => c.score), 1);
  const min = Math.min(...top.map((c) => c.score), 0);
  const cloud = [...top.slice(0, 60)].sort((a, b) =>
    a.word.localeCompare(b.word)
  );
  const search = (word: string) => ({
    ...query,
    q: collocateQuery(query.q ?? '', word, window),
    report: undefined,
    offset: undefined,
    window: undefined,
  });

  return (
    <section aria-label="Collocation" className="my-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-gray-600">Words within</span>
        {[1, 2, 3, 5, 10].map((w) => (
          <SearchLink
            key={w}
            search={{...query, window: w === 5 ? undefined : w}}
            aria-current={w === window ? 'page' : undefined}
            className={`px-2 py-0.5 rounded no-underline ${
              w === window ? 'bg-primary text-white' : 'hover:bg-gray-100'
            }`}
          >
            {w}
          </SearchLink>
        ))}
        <span className="text-gray-600">words of the query</span>
      </div>
      <p className="my-3 text-sm text-gray-600">
        Words found more often near the query than elsewhere, by log-likelihood,
        in {formatNumber(data.sampledHits)} of {formatNumber(data.totalHits)}{' '}
        hits (an even sample) compared with a sample of all speeches and stage
        directions searched. Click a word to see its hits.
      </p>
      {top.length === 0 ? (
        <p>No words occur near the query often enough.</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div
            aria-label="Collocates"
            role="list"
            className="flex flex-wrap content-start items-baseline gap-x-3 gap-y-1 self-start rounded border border-gray-200 bg-white p-4 font-serif"
          >
            {cloud.map((c) => {
              const weight = (c.score - min) / (max - min || 1);
              return (
                <SearchLink
                  key={c.word}
                  role="listitem"
                  search={search(c.word)}
                  title={`${c.count} times, score ${c.score}`}
                  className="no-underline text-primary hover:underline"
                  style={{
                    fontSize: `${0.9 + weight * 1.6}rem`,
                    opacity: 0.55 + weight * 0.45,
                  }}
                >
                  {c.word}
                </SearchLink>
              );
            })}
          </div>
          <table className="text-sm">
            <thead>
              <tr className="text-left text-gray-600">
                <th className="pr-3">Word</th>
                <th className="pr-3 text-right">Near the query</th>
                <th className="text-right">Score</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {top.map((c) => (
                <tr key={c.word} className="border-b border-gray-100">
                  <td className="pr-3">
                    <SearchLink search={search(c.word)}>{c.word}</SearchLink>
                  </td>
                  <td className="pr-3 text-right">{formatNumber(c.count)}</td>
                  <td className="text-right">{formatNumber(c.score, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
