import {useNavigate} from '@tanstack/react-router';
import SearchLink from './SearchLink';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {SearchFacets} from '../../loaders';
import {formatNumber, perTenThousand, type SearchQuery} from './query';

interface Props {
  query: SearchQuery;
  facets: SearchFacets;
}

const pill = (active: boolean) =>
  `px-2 py-0.5 rounded no-underline ${
    active ? 'bg-primary text-white' : 'hover:bg-gray-100'
  }`;

const PRIMARY = '#1f2448';

/** Hits by decade or year of the plays, absolute or per 10,000 words. */
export default function TimeSeries({query, facets: data}: Props) {
  const navigate = useNavigate();
  const byYear = data.facet === 'year';
  const relative = Boolean(query.relative);
  const points = data.values.map((v) => ({
    year: Number(v.value),
    label: v.label,
    hits: v.hits,
    words: v.words ?? 0,
    rel: perTenThousand(v.hits, v.words) ?? 0,
  }));
  const total = points.reduce((sum, p) => sum + p.hits, 0);

  // Show the hits of a decade or year.
  function open(year: number) {
    navigate({
      to: '/search',
      search: {
        ...query,
        report: undefined,
        yearFrom: year,
        yearTo: byYear ? year : year + 9,
        offset: undefined,
      },
    });
  }

  return (
    <section aria-label="Time series" className="my-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-gray-600">By</span>
        <SearchLink
          search={{...query, interval: undefined}}
          aria-current={!byYear ? 'page' : undefined}
          className={pill(!byYear)}
        >
          decade
        </SearchLink>
        <SearchLink
          search={{...query, interval: 'year'}}
          aria-current={byYear ? 'page' : undefined}
          className={pill(byYear)}
        >
          year
        </SearchLink>
        <span className="ml-4 text-gray-600">Show</span>
        <SearchLink
          search={{...query, relative: undefined}}
          aria-current={!relative ? 'page' : undefined}
          className={pill(!relative)}
        >
          hits
        </SearchLink>
        <SearchLink
          search={{...query, relative: true}}
          aria-current={relative ? 'page' : undefined}
          className={pill(relative)}
        >
          hits per 10,000 words
        </SearchLink>
      </div>
      <p className="my-3 text-sm text-gray-600">
        {formatNumber(total)} hits in plays with a normalized year.
        {relative &&
          ' Relative frequencies are hits (speeches and stage directions) per 10,000 words of the plays of the period.'}{' '}
        Click a bar to see its hits.
      </p>
      <div className="rounded border border-gray-200 bg-white p-2">
        <ResponsiveContainer width="100%" height={420}>
          <BarChart
            data={points}
            margin={{top: 10, right: 20, bottom: 20, left: 10}}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tick={{fontSize: 11}} />
            <YAxis
              tick={{fontSize: 11}}
              allowDecimals={relative}
              tickFormatter={(n: number) =>
                relative ? formatNumber(n, 1) : formatNumber(n)
              }
            />
            <Tooltip
              formatter={(_value, _name, item) => {
                const p = item.payload as (typeof points)[number];
                return relative
                  ? [
                      `${formatNumber(p.rel, 2)} (${formatNumber(p.hits)} in ${formatNumber(p.words)} words)`,
                      'per 10,000 words',
                    ]
                  : [formatNumber(p.hits), 'hits'];
              }}
            />
            <Bar
              dataKey={relative ? 'rel' : 'hits'}
              fill={PRIMARY}
              cursor="pointer"
              onClick={(entry) =>
                open((entry as unknown as {year: number}).year)
              }
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer">Table</summary>
        <table className="mt-2 text-sm">
          <thead>
            <tr className="text-left">
              <th className="pr-4">{byYear ? 'Year' : 'Decade'}</th>
              <th className="pr-4 text-right">Hits</th>
              <th className="pr-4 text-right">Words</th>
              <th className="text-right">Per 10,000 words</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {points.map((p) => (
              <tr key={p.year}>
                <td className="pr-4">
                  <SearchLink
                    search={{
                      ...query,
                      report: undefined,
                      yearFrom: p.year,
                      yearTo: byYear ? p.year : p.year + 9,
                    }}
                  >
                    {p.label}
                  </SearchLink>
                </td>
                <td className="pr-4 text-right">{formatNumber(p.hits)}</td>
                <td className="pr-4 text-right">{formatNumber(p.words)}</td>
                <td className="text-right">{formatNumber(p.rel, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
