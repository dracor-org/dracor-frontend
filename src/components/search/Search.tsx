import Header from '../Header';
import Footer from '../Footer';
import {searchUrl} from '../../loaders';
import type {SearchData} from '../../routes/search';
import SearchForm from './SearchForm';
import ReportTabs from './ReportTabs';
import ResultsSummary from './ResultsSummary';
import Concordance from './Concordance';
import Kwic from './Kwic';
import FacetSidebar from './FacetSidebar';
import Aggregation from './Aggregation';
import TimeSeries from './TimeSeries';
import Collocations from './Collocations';
import CorpusStates from './CorpusStates';
import {filtersOf, type SearchQuery} from './query';

interface Props {
  query: SearchQuery;
  data: SearchData;
  onNavigate: (query: SearchQuery) => void;
}

/** The API URL of what the current report shows, for export. */
function exportUrl(query: SearchQuery): string {
  const filters = filtersOf(query);
  switch (query.report) {
    case 'aggregation':
      return searchUrl('/facets', filters, {
        facet: query.facet ?? 'author',
        limit: 1000,
      });
    case 'timeseries':
      return searchUrl('/facets', filters, {
        facet: query.interval === 'year' ? 'year' : 'decade',
      });
    case 'collocation':
      return searchUrl('/collocations', filters, {window: query.window ?? 5});
    default:
      return searchUrl('', filters, {
        limit: query.limit ?? 20,
        offset: query.offset,
      });
  }
}

export default function Search({query, data, onNavigate}: Props) {
  const response = data.result ?? data.facets ?? data.collocations;
  const error = response?.error;
  const totalHits = response?.data?.totalHits;
  const report = query.report ?? 'concordance';

  let content = null;
  if (data.result?.data) {
    const result = data.result.data;
    content = (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          {report === 'kwic' ? (
            <Kwic query={query} result={result} />
          ) : (
            <Concordance query={query} result={result} />
          )}
          <CorpusStates corpora={result.corpora} />
        </div>
        {result.totalHits > 0 && <FacetSidebar query={query} />}
      </div>
    );
  } else if (data.facets?.data) {
    content =
      report === 'timeseries' ? (
        <TimeSeries query={query} facets={data.facets.data} />
      ) : (
        <Aggregation query={query} facets={data.facets.data} />
      );
  } else if (data.collocations?.data) {
    content = (
      <Collocations query={query} collocations={data.collocations.data} />
    );
  }

  return (
    <div className="w-full px-3.75 mx-auto">
      <title>
        {query.q ? `${query.q} - Search - DraCor` : 'Search - DraCor'}
      </title>
      <Header className={query.q ? '!mb-0' : ''}>Full-text search</Header>
      {query.q && <ReportTabs query={query} />}
      <SearchForm
        // Remount on navigation so the inputs follow the URL (back button,
        // facet links, removed filters).
        key={JSON.stringify(filtersOf(query))}
        query={query}
        onSubmit={(filters) =>
          onNavigate({
            ...filters,
            report: query.report,
            limit: query.limit,
            facet: query.facet,
            interval: query.interval,
            relative: query.relative,
            window: query.window,
          })
        }
      />
      {error && (
        <p role="alert" className="my-4 text-red-700">
          {error}
        </p>
      )}
      {query.q && totalHits !== undefined && (
        <ResultsSummary
          query={query}
          totalHits={totalHits}
          plays={data.result?.data?.plays}
          authors={data.result?.data?.authors}
          exportUrl={exportUrl(query)}
        />
      )}
      {content}
      <Footer />
    </div>
  );
}
