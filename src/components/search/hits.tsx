import {Link} from '@tanstack/react-router';
import type {SearchHit} from '../../loaders';

const sexLabels: Record<string, string> = {
  FEMALE: 'female',
  MALE: 'male',
  UNKNOWN: 'unknown',
};

export function authorNames(hit: SearchHit) {
  return hit.authors.map((a) => a.name).join(' · ') || 'Anonymous';
}

/** Act, scene etc. of a hit, from the headings of its divisions. */
export function segmentLabel(hit: SearchHit) {
  return hit.segments
    .map((s) => s.head)
    .filter(Boolean)
    .join(', ');
}

export function unitKind(hit: SearchHit) {
  return hit.type === 'stage' ? 'Stage direction' : 'Speech';
}

/** Who speaks, or in whose speech a stage direction stands. */
export function speakerLabel(hit: SearchHit) {
  const speakers = (hit.speakers ?? [])
    .map((s) => {
      const sex = s.sex && sexLabels[s.sex];
      return `${s.name ?? s.id}${sex ? ` (${sex})` : ''}`;
    })
    .join(', ');
  if (!speakers) return unitKind(hit);
  return hit.type === 'stage'
    ? `Stage direction in speech of ${speakers}`
    : `Speech of ${speakers}`;
}

/** The words matched in a hit, for highlighting them in the play. */
export function matchedWords(hit: SearchHit) {
  return [...new Set(hit.kwic.map((o) => o.match.toLowerCase()))];
}

/** Link to the hit's passage in the full text of the play. */
export function PassageLink({
  hit,
  className,
  children,
}: {
  hit: SearchHit;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      to="/$corpusId/$playId/$tab"
      params={{corpusId: hit.corpus, playId: hit.play, tab: 'text'}}
      search={{ref: hit.ref, hl: matchedWords(hit).join('|')}}
      className={className}
    >
      {children}
    </Link>
  );
}

/** Author, title, year, segment and speaker of a hit, in one line. */
export function HitCitation({hit}: {hit: SearchHit}) {
  const where = segmentLabel(hit);
  return (
    <span className="text-sm text-gray-700">
      <span className="font-semibold text-primary">{authorNames(hit)}</span>
      {' · '}
      <Link
        to="/$corpusId/$playId/$tab"
        params={{corpusId: hit.corpus, playId: hit.play, tab: 'network'}}
        className="italic"
      >
        {hit.title}
      </Link>
      {hit.yearNormalized ? ` (${hit.yearNormalized})` : ''}
      {where && <> · {where}</>}
      {' · '}
      {speakerLabel(hit)}
    </span>
  );
}
