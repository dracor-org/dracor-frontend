import type {ApiInfo, Play, PlayMetrics} from '../types';
import type {
  CorpusDetail,
  CorpusListEntry,
  SearchCollocations,
  SearchFacet,
  SearchFacets,
  SearchHit,
  SearchResult,
} from '../loaders';

export const apiInfo: ApiInfo = {
  name: 'DraCor API',
  version: '1.0.0',
  status: 'ok',
  existdb: 'test',
};

type CorpusMetrics = NonNullable<CorpusListEntry['metrics']>;

/** Full metrics object — `DracorCorpusCard` reads `wordcount.text`, so a
 * partial stub makes the card throw rather than fail an assertion. */
export function makeMetrics(
  overrides: Partial<CorpusMetrics> = {}
): CorpusMetrics {
  return {
    plays: 1,
    characters: 3,
    male: 2,
    female: 1,
    text: 1,
    sp: 1,
    stage: 1,
    wordcount: {text: 100, sp: 80, stage: 20},
    updated: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

export const corpora: CorpusListEntry[] = [
  {
    name: 'test',
    title: 'Test Drama Corpus',
    acronym: 'TestDraCor',
    repository: 'https://github.com/dracor-org/testdracor',
    commit: '0123456789abcdef0123456789abcdef01234567',
    metrics: {
      plays: 2,
      characters: 12,
      male: 7,
      female: 5,
      text: 3,
      sp: 4,
      stage: 5,
      wordcount: {text: 1000, sp: 800, stage: 200},
      updated: '2026-01-01T00:00:00Z',
    },
  },
  {
    name: 'small',
    title: 'Small Drama Corpus',
    acronym: 'SmallDraCor',
    repository: 'https://github.com/dracor-org/smalldracor',
    commit: 'fedcba9876543210fedcba9876543210fedcba98',
    metrics: {
      plays: 1,
      characters: 3,
      male: 2,
      female: 1,
      text: 1,
      sp: 1,
      stage: 1,
      wordcount: {text: 100, sp: 80, stage: 20},
      updated: '2026-01-01T00:00:00Z',
    },
  },
];

export const corpus: CorpusDetail = {
  name: 'test',
  title: 'Test Drama Corpus',
  acronym: 'TestDraCor',
  description: 'A corpus assembled for the test suite.',
  repository: 'https://github.com/dracor-org/testdracor',
  commit: '0123456789abcdef0123456789abcdef01234567',
  licence: 'CC0',
  licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  plays: [
    {
      id: 'test000001',
      name: 'mustermann-mustertragoedie',
      title: 'Mustertragödie',
      subtitle: 'Ein Trauerspiel in fünf Aufzügen',
      authors: [{name: 'Mustermann, Maria'}],
      editors: [{name: 'Beispiel, Bernd', role: 'translator'}],
      yearNormalized: 1799,
      yearWritten: '1798',
      yearPremiered: '1799',
      yearPrinted: '1800',
      networkSize: '4',
      wikidataId: 'Q1',
    },
    {
      id: 'test000002',
      name: 'anonymous-lustspiel',
      title: 'Lustspiel',
      yearNormalized: 1850,
      networkSize: '2',
    },
  ],
};

export const play: Play = {
  id: 'test000001',
  name: 'mustermann-mustertragoedie',
  corpus: 'test',
  title: 'Mustertragödie',
  subtitle: 'Ein Trauerspiel in fünf Aufzügen',
  authors: [{name: 'Mustermann, Maria', fullname: 'Maria Mustermann'}],
  editors: [{name: 'Beispiel, Bernd', fullname: 'Bernd Beispiel'}],
  genre: 'Tragedy',
  libretto: false,
  originalSource: 'Musterverlag, Musterstadt 1800',
  source: {name: 'TextGrid', url: 'https://textgrid.invalid/test000001'},
  wikidataId: 'Q42',
  yearNormalized: 1799,
  yearWritten: '1798',
  yearPremiered: '1799',
  yearPrinted: '1800',
  characters: [
    {id: 'koenig', name: 'König', sex: 'MALE'},
    {id: 'koenigin', name: 'Königin', sex: 'FEMALE'},
    {id: 'bote', name: 'Bote', sex: 'MALE'},
    {id: 'volk', name: 'Volk', sex: 'UNKNOWN', isGroup: true},
  ],
  segments: [
    {
      number: 1,
      title: 'Act 1, Scene 1',
      type: 'scene',
      speakers: ['koenig', 'koenigin'],
    },
    {
      number: 2,
      title: 'Act 1, Scene 2',
      type: 'scene',
      speakers: ['koenig', 'bote'],
    },
    {
      number: 3,
      title: 'Act 2, Scene 1',
      type: 'scene',
      speakers: ['koenigin', 'volk'],
    },
  ],
  relations: [
    {source: 'koenig', target: 'koenigin', type: 'siblings', directed: false},
    {source: 'bote', target: 'koenig', type: 'associatedWith', directed: true},
  ],
};

export const playMetrics: PlayMetrics = {
  id: 'test000001',
  name: 'mustermann-mustertragoedie',
  corpus: 'test',
  nodes: [
    {
      id: 'koenig',
      betweenness: 1,
      closeness: 1,
      degree: 2,
      eigenvector: 0.7,
      weightedDegree: 2,
    },
    {
      id: 'koenigin',
      betweenness: 0,
      closeness: 0.6,
      degree: 2,
      eigenvector: 0.5,
      weightedDegree: 2,
    },
    {
      id: 'bote',
      betweenness: 0,
      closeness: 0.5,
      degree: 1,
      eigenvector: 0.3,
      weightedDegree: 1,
    },
    {
      id: 'volk',
      betweenness: 0,
      closeness: 0.5,
      degree: 1,
      eigenvector: 0.2,
      weightedDegree: 1,
    },
  ],
  averageClustering: 0,
  averageDegree: 1.5,
  averagePathLength: 1.5,
  density: 0.5,
  diameter: 2,
  maxDegree: 2,
  maxDegreeIds: ['koenig', 'koenigin'],
  numConnectedComponents: 1,
  numEdges: 3,
  size: 4,
  wikipediaLinkCount: 1,
};

export const playTei = `<?xml version="1.0" encoding="UTF-8"?>
<TEI xmlns="http://www.tei-c.org/ns/1.0">
  <teiHeader><fileDesc><titleStmt><title>Mustertragödie</title></titleStmt></fileDesc></teiHeader>
  <text><body><div type="act"><head>Erster Aufzug</head>
    <sp who="#koenig"><speaker>König</speaker><p>Ein Musterwort.</p></sp>
  </div></body></text>
</TEI>`;

export const docMarkdown = `# About DraCor

A paragraph rendered by the doc page test.
`;

// Shaped like the real bibliography: an intro paragraph, year sections in
// descending order, and an entry that wraps onto an unbulleted second line.
export const researchMarkdown = `# Research

This continuously updated bibliography compiles research publications.

## 2026

* Ada Lovelace: A Note on Dramatic Engines. 2026.
* Bertolt Brecht: Verfremdung, quantifiziert. 2026.

## 2025

* Clara Zetkin: Networks of the Stage. 2025.

## 2024

* Dora Diamant: Counting Scenes. In: Journal of Counting. 2024.
Continued on a second line without a bullet.

## 2023

* Emmy Noether: Symmetries of Dialogue. 2023.
`;

const searchHitBase = {
  corpus: 'test',
  play: 'mustermann-mustertragoedie',
  id: 'test000001',
  uri: 'https://dracor.org/id/test000001',
  title: 'Mustertragödie',
  authors: [{name: 'Mustermann, Maria'}],
  yearNormalized: 1799,
  commit: '0123456789abcdef0123456789abcdef01234567',
  licence: 'CC0 1.0',
  licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
};

const dts = 'https://api.invalid/v1/dts';

export function makeSearchHit(n: number, overrides: Partial<SearchHit> = {}) {
  const ref = `body/div[1]/div[1]/sp[${n}]`;
  const params = `resource=${encodeURIComponent(searchHitBase.uri)}&ref=${encodeURIComponent(ref)}`;
  return {
    ...searchHitBase,
    type: 'sp',
    ref,
    citeType: 'speech',
    segments: [
      {type: 'act', head: 'Erster Aufzug'},
      {type: 'scene', head: 'Erster Auftritt'},
    ],
    speakers: [{id: 'emilia', name: 'Emilia', sex: 'FEMALE'}],
    navigation: `${dts}/navigation?${params}`,
    document: `${dts}/document?${params}`,
    kwic: [{left: 'Ich sterbe den', match: 'Tod', right: ' der Liebe.'}],
    ...overrides,
  } as SearchHit;
}

export function makeSearchResult(
  total: number,
  offset = 0,
  limit = 20
): SearchResult {
  const count = Math.max(0, Math.min(limit, total - offset));
  return {
    totalHits: total,
    plays: total ? 1 : 0,
    authors: total ? 1 : 0,
    offset,
    limit,
    corpora: total
      ? [
          {
            name: 'test',
            uri: 'https://dracor.org/id/test',
            commit: '0123456789abcdef0123456789abcdef01234567',
            licence: 'CC0',
            licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
          },
        ]
      : [],
    hits: Array.from({length: count}, (_, i) => makeSearchHit(offset + i + 1)),
  };
}

/** Facet values: years and decades of the fixture plays, else two values. */
export function makeSearchFacets(facet: SearchFacet): SearchFacets {
  const values: Record<SearchFacet, SearchFacets['values']> = {
    corpus: [{value: 'test', label: 'Test Drama Corpus', hits: 2, words: 900}],
    play: [
      {
        value: 'test000001',
        label: 'Mustertragödie',
        hits: 2,
        words: 800,
        corpus: 'test',
        play: 'mustermann-mustertragoedie',
        authors: ['Mustermann, Maria'],
        yearNormalized: 1799,
      },
    ],
    author: [
      {
        value: 'Mustermann, Maria',
        label: 'Mustermann, Maria',
        hits: 2,
        words: 800,
      },
      {value: '', label: 'Anonymous', hits: 1, words: 100},
    ],
    year: [
      {value: '1799', label: '1799', hits: 2, words: 800},
      {value: '1850', label: '1850', hits: 0, words: 100},
    ],
    decade: [
      {value: '1790', label: '1790s', hits: 2, words: 800},
      {value: '1850', label: '1850s', hits: 0, words: 100},
    ],
    type: [
      {value: 'sp', label: 'Speeches', hits: 2},
      {value: 'stage', label: 'Stage directions', hits: 1},
    ],
    sex: [
      {value: 'FEMALE', label: 'FEMALE', hits: 2},
      {value: '', label: 'Not specified', hits: 1},
    ],
    speaker: [
      {
        value: 'emilia',
        label: 'Emilia',
        hits: 2,
        corpus: 'test',
        play: 'mustermann-mustertragoedie',
        id: 'test000001',
        title: 'Mustertragödie',
        sex: 'FEMALE',
      },
    ],
  };
  return {facet, totalHits: 3, values: values[facet]};
}

export const searchCollocations: SearchCollocations = {
  totalHits: 3,
  sampledHits: 3,
  window: 5,
  collocates: [
    {word: 'leben', count: 5, score: 20.5},
    {word: 'grab', count: 3, score: 9.25},
  ],
};
