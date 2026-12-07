import {useState} from 'react';
import {dtsDocumentUrl, type SearchHit, type SearchResult} from '../../loaders';
import Pager from './Pager';
import TeiPassage from './TeiPassage';
import {HitCitation, matchedWords, PassageLink, unitKind} from './hits';
import {unitLabel, type SearchQuery} from './query';

interface Props {
  query: SearchQuery;
  result: SearchResult;
}

function Hit({hit, n}: {hit: SearchHit; n: number}) {
  const [more, setMore] = useState(false);
  const kind = unitKind(hit).toLowerCase();
  return (
    <li className="rounded border border-gray-200 bg-white shadow-sm">
      <div className="flex items-start gap-3 border-b border-gray-100 px-3 py-2">
        <span className="shrink-0 rounded bg-primary px-2 py-0.5 text-sm font-semibold text-white">
          {n}
        </span>
        <div className="flex-1">
          <HitCitation hit={hit} />
        </div>
        <button
          type="button"
          aria-expanded={more}
          onClick={() => setMore(!more)}
          className="shrink-0 rounded border border-gray-300 px-2 py-0.5 text-sm hover:border-primary"
        >
          {more ? 'Less' : 'More'}
        </button>
      </div>
      <div className="px-4 py-2 font-serif text-[1.05rem] leading-relaxed">
        {more ? (
          <TeiPassage
            url={dtsDocumentUrl(hit.uri, hit.ref)}
            words={matchedWords(hit)}
          />
        ) : (
          hit.kwic.map((o) => (
            <p
              key={`${o.left}\u0000${o.match}\u0000${o.right}`}
              className="my-1"
            >
              {o.left && <>{o.left} </>}
              <mark className="search-hit">{o.match}</mark>
              {o.right && <> {o.right}</>}
            </p>
          ))
        )}
      </div>
      <div className="flex flex-wrap gap-x-4 px-4 pb-2 text-xs text-gray-500">
        <PassageLink hit={hit}>Show in play</PassageLink>
        <a href={hit.document} title={hit.ref}>
          TEI of this {kind} (DTS)
        </a>
        <a href={hit.uri}>{hit.uri.replace(/^https?:\/\//, '')}</a>
        {hit.licence &&
          (hit.licenceUrl ? (
            <a href={hit.licenceUrl}>{hit.licence}</a>
          ) : (
            <span>{hit.licence}</span>
          ))}
      </div>
    </li>
  );
}

export default function Concordance({query, result}: Props) {
  if (result.totalHits === 0) {
    return <p className="my-4">No {unitLabel(query.type, 2)} found.</p>;
  }
  return (
    <section aria-label="Search results">
      <Pager query={query} result={result} withSizes />
      <ol aria-label="Hits" className="flex list-none flex-col gap-3 p-0">
        {result.hits.map((hit, i) => (
          <Hit
            key={`${hit.id}/${hit.ref}`}
            hit={hit}
            n={result.offset + i + 1}
          />
        ))}
      </ol>
      <Pager query={query} result={result} />
    </section>
  );
}
