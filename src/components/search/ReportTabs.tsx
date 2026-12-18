import SearchLink from './SearchLink';
import {reports, type SearchQuery} from './query';

/**
 * The reports on the search, as tabs in the navy bar under the header, like
 * the tabs of a play. Plain links rather than the `Tabs` of `@dracor/react`,
 * whose active state can't tell links apart that differ only in their search
 * parameters.
 */
export default function ReportTabs({query}: {query: SearchQuery}) {
  const current = query.report ?? 'concordance';
  return (
    <nav
      aria-label="Reports"
      className="dracor-tabs -mx-3.75 mb-4 bg-primary px-4"
    >
      <div className="flex flex-nowrap overflow-x-auto whitespace-nowrap">
        {reports.map(({name, label}) => (
          <SearchLink
            key={name}
            search={{
              ...query,
              report: name === 'concordance' ? undefined : name,
              offset: undefined,
            }}
            aria-current={name === current ? 'page' : undefined}
            className={name === current ? 'active' : ''}
          >
            {label}
          </SearchLink>
        ))}
      </div>
    </nav>
  );
}
