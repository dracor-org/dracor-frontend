import {use, useState, type FormEvent, type ReactNode} from 'react';
import {DracorContext} from '../../context';
import type {CorpusListEntry, SearchFilters} from '../../loaders';
import type {SearchQuery} from './query';

interface Props {
  query: SearchQuery;
  onSubmit: (filters: SearchFilters) => void;
}

const field =
  'border border-gray-300 rounded px-2 py-1 bg-white focus:outline-primary';

function Field({label, children}: {label: string; children: ReactNode}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-gray-600">{label}</span>
      {children}
    </label>
  );
}

export default function SearchForm({query, onSubmit}: Props) {
  const {corpora} = use(DracorContext) as {corpora: CorpusListEntry[]};
  const [q, setQ] = useState(query.q ?? '');
  const [corpus, setCorpus] = useState(query.corpus ?? '');
  const [type, setType] = useState<string>(query.type ?? '');
  const [sex, setSex] = useState<string>(query.sex ?? '');
  const [author, setAuthor] = useState(query.author ?? '');
  const [title, setTitle] = useState(query.title ?? '');
  const [yearFrom, setYearFrom] = useState(query.yearFrom?.toString() ?? '');
  const [yearTo, setYearTo] = useState(query.yearTo?.toString() ?? '');
  const [speaker, setSpeaker] = useState(query.speaker ?? '');
  const [showOptions, setShowOptions] = useState(
    Boolean(
      query.author ||
      query.title ||
      query.yearFrom !== undefined ||
      query.yearTo !== undefined ||
      query.speaker
    )
  );

  function submit(event: FormEvent) {
    event.preventDefault();
    const year = (value: string) =>
      /^-?\d+$/.test(value.trim()) ? Number(value) : undefined;
    const filters: SearchFilters = {
      q: q.trim() || undefined,
      corpus: corpus || undefined,
      // The play filter only makes sense within its corpus.
      play:
        query.play && corpus === (query.corpus ?? '') ? query.play : undefined,
      type: (type || undefined) as SearchFilters['type'],
      sex: (sex || undefined) as SearchFilters['sex'],
      author: author.trim() || undefined,
      title: title.trim() || undefined,
      yearFrom: year(yearFrom),
      yearTo: year(yearTo),
      speaker: speaker.trim() || undefined,
    };
    onSubmit(filters);
  }

  return (
    <form role="search" onSubmit={submit} className="my-4 flex flex-col gap-3">
      <div className="flex gap-2">
        <input
          type="search"
          name="q"
          aria-label="Search terms"
          placeholder='e.g. Liebe, lieb*, "heute ist Sonntag", "liebe tod"~5'
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className={`${field} flex-1 text-lg`}
        />
        <button
          type="submit"
          className="rounded bg-primary text-white px-4 py-1 hover:opacity-90"
        >
          Search
        </button>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Corpus">
          <select
            value={corpus}
            onChange={(e) => setCorpus(e.target.value)}
            className={field}
          >
            <option value="">All corpora</option>
            {corpora.map((c) => (
              <option key={c.name} value={c.name}>
                {c.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="In">
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className={field}
          >
            <option value="">Speeches and stage directions</option>
            <option value="sp">Speeches</option>
            <option value="stage">Stage directions</option>
          </select>
        </Field>
        <Field label="Speaker sex">
          <select
            value={sex}
            onChange={(e) => setSex(e.target.value)}
            className={field}
          >
            <option value="">Any</option>
            <option value="FEMALE">Female</option>
            <option value="MALE">Male</option>
            <option value="UNKNOWN">Unknown</option>
          </select>
        </Field>
        <button
          type="button"
          aria-expanded={showOptions}
          onClick={() => setShowOptions(!showOptions)}
          className="text-sm rounded border border-gray-300 px-3 py-1 hover:border-primary"
        >
          {showOptions ? 'Fewer options' : 'More options'}
        </button>
      </div>
      {showOptions && (
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Author">
            <input
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="e.g. Kotzebue"
              className={field}
            />
          </Field>
          <Field label="Title">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Faust"
              className={field}
            />
          </Field>
          <Field label="Year from">
            <input
              inputMode="numeric"
              value={yearFrom}
              onChange={(e) => setYearFrom(e.target.value)}
              placeholder="1770"
              className={`${field} w-24`}
            />
          </Field>
          <Field label="Year to">
            <input
              inputMode="numeric"
              value={yearTo}
              onChange={(e) => setYearTo(e.target.value)}
              placeholder="1830"
              className={`${field} w-24`}
            />
          </Field>
          <Field label="Speaker">
            <input
              value={speaker}
              onChange={(e) => setSpeaker(e.target.value)}
              placeholder="name or ID, e.g. Gretchen"
              className={field}
            />
          </Field>
        </div>
      )}
      <details className="text-sm text-gray-600">
        <summary className="cursor-pointer">Query syntax</summary>
        <ul className="list-disc pl-5 mt-1">
          <li>
            Matching ignores case. Words aren&rsquo;t reduced to their stem: use{' '}
            <code>lieb*</code> for all words starting with &ldquo;lieb&rdquo;,{' '}
            <code>?</code> for a single character.
          </li>
          <li>
            Several words find speeches containing all of them; <code>OR</code>{' '}
            and <code>NOT</code> work too.
          </li>
          <li>
            <code>&quot;heute ist Sonntag&quot;</code> finds the phrase,{' '}
            <code>&quot;liebe tod&quot;~5</code> both words at most five words
            apart.
          </li>
          <li>
            A hit is a speech or a stage direction. A stage direction inside a
            speech counts as a stage direction, not as part of the speech; the
            speaker filters keep it if the speech matches them. Speaker names
            aren&rsquo;t searched.
          </li>
          <li>
            Years are the normalized years of the plays. Author and title match
            any part of the name.
          </li>
        </ul>
      </details>
    </form>
  );
}
