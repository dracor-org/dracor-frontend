import {createFileRoute, getRouteApi, redirect} from '@tanstack/react-router';
import PlayInfo from '../../../components/Play';

const VALID_TABS = new Set([
  'network',
  'relations',
  'speech',
  'text',
  'downloads',
  'tools',
]);

const parentRouteApi = getRouteApi('/$corpusId/$playId');

/**
 * A passage of the full text to show, from the full-text search: `ref` is the
 * DTS ref of a CitableUnit, `hl` the words to highlight in it, separated by
 * `|`.
 */
interface PassageSearch {
  ref?: string;
  hl?: string;
}

function validateSearch(search: Record<string, unknown>): PassageSearch {
  const result: PassageSearch = {};
  if (typeof search.ref === 'string' && search.ref) result.ref = search.ref;
  if (typeof search.hl === 'string' && search.hl) result.hl = search.hl;
  return result;
}

export const Route = createFileRoute('/$corpusId/$playId/$tab')({
  validateSearch,
  beforeLoad: ({params}) => {
    if (!VALID_TABS.has(params.tab)) {
      throw redirect({
        to: '/$corpusId/$playId/$tab',
        params: {
          corpusId: params.corpusId,
          playId: params.playId,
          tab: 'network',
        },
        replace: true,
      });
    }
  },
  component: PlayTabRoute,
});

function PlayTabRoute() {
  const {tab} = Route.useParams();
  const {ref, hl} = validateSearch(Route.useSearch());
  const {play, metrics} = parentRouteApi.useLoaderData();
  return (
    <PlayInfo
      play={play}
      metrics={metrics}
      tab={tab}
      passage={ref ? {ref, words: hl ? hl.split('|') : []} : undefined}
    />
  );
}
