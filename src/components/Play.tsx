import {Suspense, lazy, useMemo, useState, type ReactNode} from 'react';
import {Link} from '@tanstack/react-router';
import {apiUrl} from '../loaders';
import {makeGraph} from '../network';
import PlayDetailsHeader from './PlayDetailsHeader';
import PlayDetailsNav from './PlayDetailsNav';
import PlayDetailsTab from './PlayDetailsTab';
import CastList from './CastList';
import SourceInfo from './SourceInfo';
import DownloadLinks from './DownloadLinks';
import SpeechDistribution, {SpeechDistributionNav} from './SpeechDistribution';
import TEIPanel from './TEIPanel';
import ToolsTab from './ToolsTab';
import PlayMetrics from './PlayMetrics';
import Segments from './Segments';
import type {Character, Play, PlayMetrics as PlayMetricsData} from '../types';

// Sigma + graphology + edge/node programs run to ~800 KB. Keep them
// out of the play route's synchronous chunk; the tabs that need them
// (Network, Relations) pay the load cost on demand.
const NetworkGraph = lazy(() => import('./NetworkGraph'));
const RelationsGraph = lazy(() => import('./RelationsGraph'));

// Sigma v3's WebGL edge program doesn't parse 8-char hex reliably —
// keep edge color as 6-char and let opacity fall out of the palette.
const edgeColor = '#61affe';
const nodeColor = '#61affe';

const nodeProps = (node: Character) => {
  const {sex} = node;
  const color = sex === 'MALE' || sex === 'FEMALE' ? '#1f2448' : '#61affe';
  const type = sex === 'MALE' ? 'square' : 'circle';
  return {color, type};
};

const navItems = [
  {name: 'network', label: 'Network'},
  {name: 'relations', label: 'Relations'},
  {name: 'speech', label: 'Speech distribution'},
  {name: 'text', label: 'Full text'},
  {name: 'downloads', label: 'Downloads'},
  {name: 'tools', label: 'Tools'},
];

interface Props {
  play: Play;
  metrics?: PlayMetricsData;
  tab?: string;
  /** Passage to show in the full text, with words to highlight. */
  passage?: {ref: string; words: string[]};
}

export default function PlayInfo({play, metrics, tab: rawTab, passage}: Props) {
  const [chartType, setChartType] = useState('sapogov');

  const graph = useMemo(
    () => makeGraph(play.characters, play.segments, nodeProps, edgeColor),
    [play]
  );

  // Resolve the active tab from the route param; fall back to network.
  let tab = rawTab || 'network';
  if (tab === 'relations' && !play.relations) tab = 'network';

  const groups = play.characters
    .filter((m) => Boolean(m.isGroup))
    .map((m) => m.id);

  const teiUrl = `${apiUrl}/corpora/${play.corpus}/plays/${play.name}/tei`;

  const castList = <CastList hasTitle characters={play.characters || []} />;

  const playMetrics = <PlayMetrics play={play} metrics={metrics} />;

  let tabContent: ReactNode;
  let description: ReactNode;
  let characters: ReactNode = null;
  let metricsPane: ReactNode = null;
  let segments: ReactNode = null;

  if (tab === 'speech') {
    tabContent = (
      <SpeechDistribution
        type={chartType}
        segments={play.segments}
        {...{groups}}
      />
    );
    description = (
      <SpeechDistributionNav
        type={chartType}
        onChange={(type) => setChartType(type)}
      />
    );
  } else if (tab === 'downloads') {
    tabContent = <DownloadLinks play={play} />;
    description = (
      <p>
        This tab provides download options for different semantic layers of a
        single play in different formats for a closer analysis with appropriate
        tools.
      </p>
    );
  } else if (tab === 'text') {
    tabContent = <TEIPanel url={teiUrl} passage={passage} />;
    description = (
      <SourceInfo source={play.source} original={play.originalSource} />
    );
    segments = <Segments play={play} />;
  } else if (tab === 'relations') {
    tabContent = (
      <Suspense fallback={<p className="loading">Loading…</p>}>
        <RelationsGraph {...{play, nodeColor, edgeColor}} />
      </Suspense>
    );
    characters = castList;
    description = (
      <p>
        This tab visualises kinship and other relationship data, following the
        encoding scheme proposed in{' '}
        <a href="https://doi.org/10.5281/zenodo.4621778">
          Wiedmer, Pagel, Reiter 2020
        </a>
        .
      </p>
    );
  } else if (tab === 'tools') {
    tabContent = <ToolsTab corpusId={play.corpus} playId={play.name} />;
    description = (
      <p>
        This tab provides links to third-party tools. The selected text layer
        will be loaded from the DraCor API for external analysis.
      </p>
    );
  } else {
    tabContent = (
      <Suspense fallback={<p className="loading">Loading…</p>}>
        <NetworkGraph {...{graph, nodeColor, edgeColor}} />
      </Suspense>
    );
    characters = castList;
    metricsPane = playMetrics;
    description = (
      <p>
        This tab displays a character network based on a particular
        formalisation of shared presence within structural units of a play. If
        you intend to use the data for research, bear in mind that it is derived
        from baseline TEI annotation. We recommend consulting{' '}
        <Link to="/doc/$slug" params={{slug: 'faq'}}>
          our FAQs
        </Link>{' '}
        for details on the underlying assumptions and implementation.
      </p>
    );
  }

  const authors = play.authors.map((a) => a.name).join(' · ');

  // Hide the relations tab when the play has no relation data.
  const items = navItems.filter(
    (item) => item.name !== 'relations' || play.relations
  );

  return (
    <div className="h-full md:flex md:flex-col">
      <title>{`${authors}: ${play.title} - DraCor`}</title>
      <PlayDetailsHeader play={play}>
        <PlayDetailsNav
          items={items}
          corpusId={play.corpus}
          playId={play.name}
        />
      </PlayDetailsHeader>
      <div className="w-full px-3.75 mx-auto">
        <PlayDetailsTab
          characters={characters}
          description={description}
          metrics={metricsPane}
          segments={segments}
        >
          {tabContent}
        </PlayDetailsTab>
      </div>
    </div>
  );
}
