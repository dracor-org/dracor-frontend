import {use} from 'react';
import {Link} from '@tanstack/react-router';
import {DracorContext} from '../../context';
import type {CorpusListEntry, SearchCorpusState} from '../../loaders';

/** The searched corpora at the commit searched, with their licence. */
export default function CorpusStates({
  corpora,
}: {
  corpora: SearchCorpusState[];
}) {
  const {corpora: known} = use(DracorContext) as {corpora: CorpusListEntry[]};
  if (corpora.length === 0) return null;
  return (
    <section
      aria-label="Searched corpus versions"
      className="mt-6 text-sm text-gray-600"
    >
      <h2 className="font-semibold">Searched corpus versions</h2>
      <ul>
        {corpora.map((c) => {
          const repository = known.find((e) => e.name === c.name)?.repository;
          const short = c.commit?.slice(0, 7);
          return (
            <li key={c.name}>
              <Link to="/$corpusId" params={{corpusId: c.name}}>
                {c.name}
              </Link>
              {short && (
                <>
                  {' at commit '}
                  {repository ? (
                    <a href={`${repository}/tree/${c.commit}`}>{short}</a>
                  ) : (
                    <code>{short}</code>
                  )}
                </>
              )}
              {c.licence && (
                <>
                  {', '}
                  {c.licenceUrl ? (
                    <a href={c.licenceUrl}>{c.licence}</a>
                  ) : (
                    c.licence
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
