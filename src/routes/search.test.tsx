import {http, HttpResponse} from 'msw';
import {screen, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {server} from '../mocks/server';
import {
  makeSearchFacets,
  makeSearchHit,
  makeSearchResult,
  searchCollocations,
} from '../mocks/fixtures';
import {renderRoute} from '../testUtils';

/** Record the query string of every request to a search endpoint. */
function capture(path = '/search', total = 2) {
  const seen: URLSearchParams[] = [];
  server.use(
    http.get(`*${path}`, ({request}) => {
      const params = new URL(request.url).searchParams;
      seen.push(params);
      if (path === '/search/facets') {
        return HttpResponse.json(
          makeSearchFacets((params.get('facet') ?? 'author') as never)
        );
      }
      if (path === '/search/collocations') {
        return HttpResponse.json({
          ...searchCollocations,
          window: Number(params.get('window')),
        });
      }
      const offset = Number(params.get('offset') ?? 0);
      const limit = Number(params.get('limit') ?? 20);
      return HttpResponse.json(makeSearchResult(total, offset, limit));
    })
  );
  return seen;
}

function hitItems() {
  return within(screen.getByRole('list', {name: 'Hits'})).getAllByRole(
    'listitem'
  );
}

// Form and URL

test('shows only the form without a query', async () => {
  const seen = capture();
  await renderRoute('/search');
  expect(await screen.findByRole('search')).toBeInTheDocument();
  expect(screen.queryByRole('navigation', {name: 'Reports'})).toBeNull();
  expect(seen).toHaveLength(0);
});

test('passes the filters in the URL on to the API', async () => {
  const seen = capture();
  await renderRoute(
    '/search?q=Tod&corpus=test&play=mustermann-mustertragoedie&type=sp&sex=FEMALE&author=muster&title=trag&yearFrom=1700&yearTo=1800&speaker=emilia&offset=20&limit=50'
  );
  expect(seen).toHaveLength(1);
  expect(Object.fromEntries(seen[0])).toEqual({
    q: 'Tod',
    corpus: 'test',
    play: 'mustermann-mustertragoedie',
    type: 'sp',
    sex: 'FEMALE',
    author: 'muster',
    title: 'trag',
    yearFrom: '1700',
    yearTo: '1800',
    speaker: 'emilia',
    limit: '50',
    offset: '20',
  });
});

test('drops invalid parameters instead of sending them', async () => {
  const seen = capture();
  await renderRoute(
    '/search?q=Tod&type=bogus&sex=x&offset=-3&yearFrom=soon&limit=7&report=nope'
  );
  expect(Object.fromEntries(seen[0])).toEqual({q: 'Tod', limit: '20'});
});

test('submits the form into the URL', async () => {
  const seen = capture();
  const {router} = await renderRoute('/search');
  await userEvent.type(await screen.findByLabelText('Search terms'), 'Liebe');
  await userEvent.selectOptions(screen.getByLabelText('Corpus'), 'test');
  await userEvent.selectOptions(screen.getByLabelText('In'), 'sp');
  await userEvent.selectOptions(screen.getByLabelText('Speaker sex'), 'FEMALE');
  await userEvent.click(screen.getByRole('button', {name: 'More options'}));
  await userEvent.type(screen.getByLabelText('Author'), 'Muster');
  await userEvent.type(screen.getByLabelText('Year from'), '1750');
  await userEvent.type(screen.getByLabelText('Year to'), '1800');
  await userEvent.click(screen.getByRole('button', {name: 'Search'}));
  expect(await screen.findByRole('list', {name: 'Hits'})).toBeInTheDocument();
  expect(router.state.location.search).toEqual({
    q: 'Liebe',
    corpus: 'test',
    type: 'sp',
    sex: 'FEMALE',
    author: 'Muster',
    yearFrom: 1750,
    yearTo: 1800,
  });
  expect(seen).toHaveLength(1);
});

test('opens the options when the URL has one', async () => {
  await renderRoute('/search?q=Tod&speaker=emilia');
  expect(await screen.findByLabelText('Speaker')).toHaveValue('emilia');
});

test('shows the API message for a rejected query', async () => {
  server.use(
    http.get('*/search', () =>
      HttpResponse.json({error: 'Invalid query: Syntax error'}, {status: 400})
    )
  );
  await renderRoute('/search?q=Tod%20AND');
  expect(await screen.findByRole('alert')).toHaveTextContent('Syntax error');
  expect(screen.getByRole('search')).toBeInTheDocument();
});

// Summary

test('summarizes the hits and lists the filters', async () => {
  await renderRoute('/search?q=Tod&corpus=test&yearFrom=1700&yearTo=1800');
  const summary = await screen.findByRole('region', {name: 'Results summary'});
  expect(summary).toHaveTextContent(
    '2 speeches and stage directions in 1 play by 1 author'
  );
  expect(
    within(summary).getByRole('link', {
      name: 'Remove filter years: 1700–1800',
    })
  ).toHaveAttribute('href', '/search?q=Tod&corpus=test');
  expect(
    within(summary).getByRole('link', {name: 'Remove filter corpus: test'})
  ).toHaveAttribute('href', '/search?q=Tod&yearFrom=1700&yearTo=1800');
  expect(
    within(summary).getByRole('link', {name: 'Export (JSON)'})
  ).toHaveAttribute(
    'href',
    '/api/v1/search?q=Tod&corpus=test&yearFrom=1700&yearTo=1800&limit=20'
  );
});

test('says so when nothing is found', async () => {
  server.use(
    http.get('*/search', () => HttpResponse.json(makeSearchResult(0)))
  );
  await renderRoute('/search?q=Hallodri&type=sp');
  expect(await screen.findByText('No speeches found.')).toBeInTheDocument();
});

// Concordance

test('shows each hit with its context, play and passage links', async () => {
  await renderRoute('/search?q=Tod');
  await screen.findByRole('list', {name: 'Hits'});
  expect(hitItems()).toHaveLength(2);
  const first = hitItems()[0];
  expect(within(first).getByText('Tod').tagName).toBe('MARK');
  expect(first).toHaveTextContent('Ich sterbe den Tod der Liebe.');
  expect(first).toHaveTextContent(
    'Mustermann, Maria · Mustertragödie (1799) · Erster Aufzug, Erster Auftritt · Speech of Emilia (female)'
  );
  expect(
    within(first).getByRole('link', {name: 'Mustertragödie'})
  ).toHaveAttribute('href', '/test/mustermann-mustertragoedie/network');
  expect(
    within(first).getByRole('link', {name: 'Show in play'})
  ).toHaveAttribute(
    'href',
    '/test/mustermann-mustertragoedie/text?ref=body%2Fdiv%5B1%5D%2Fdiv%5B1%5D%2Fsp%5B1%5D&hl=tod'
  );
  expect(
    within(first).getByRole('link', {name: /TEI of this speech/})
  ).toHaveAttribute('href', makeSearchHit(1).document);
});

test('labels stage directions inside a speech', async () => {
  server.use(
    http.get('*/search', () =>
      HttpResponse.json({
        ...makeSearchResult(1),
        hits: [makeSearchHit(1, {type: 'stage', citeType: 'speech'})],
      })
    )
  );
  await renderRoute('/search?q=ab&type=stage');
  await screen.findByRole('list', {name: 'Hits'});
  expect(hitItems()[0]).toHaveTextContent(
    'Stage direction in speech of Emilia (female)'
  );
});

test('cites the corpus version with commit and licence', async () => {
  await renderRoute('/search?q=Tod');
  const versions = await screen.findByRole('region', {
    name: 'Searched corpus versions',
  });
  expect(within(versions).getByRole('link', {name: '0123456'})).toHaveAttribute(
    'href',
    'https://github.com/dracor-org/testdracor/tree/0123456789abcdef0123456789abcdef01234567'
  );
  expect(within(versions).getByRole('link', {name: 'CC0'})).toBeInTheDocument();
});

test('pages through the hits and changes the page size', async () => {
  const seen = capture('/search', 120);
  const {router} = await renderRoute('/search?q=Tod');
  expect(await screen.findAllByText('Hits 1–20 of 120')).not.toHaveLength(0);
  await userEvent.click(screen.getAllByRole('link', {name: /Next/})[0]);
  expect(await screen.findAllByText('Hits 21–40 of 120')).not.toHaveLength(0);
  expect(router.state.location.search).toEqual({q: 'Tod', offset: 20});
  await userEvent.click(screen.getByRole('link', {name: '50'}));
  expect(await screen.findAllByText('Hits 1–50 of 120')).not.toHaveLength(0);
  expect(router.state.location.search).toEqual({q: 'Tod', limit: 50});
  expect(seen.map((p) => [p.get('offset'), p.get('limit')])).toEqual([
    [null, '20'],
    ['20', '20'],
    [null, '50'],
  ]);
});

// Keyword in context

test('shows one KWIC row per occurrence and sorts them', async () => {
  server.use(
    http.get('*/search', () =>
      HttpResponse.json({
        ...makeSearchResult(2),
        hits: [
          makeSearchHit(1, {
            kwic: [
              {left: 'a', match: 'Tod', right: 'zuletzt'},
              {left: 'b', match: 'Tod', right: 'allein'},
            ],
          }),
          makeSearchHit(2, {
            kwic: [{left: 'c', match: 'Tod', right: 'mitten'}],
          }),
        ],
      })
    )
  );
  await renderRoute('/search?q=Tod&report=kwic');
  const table = await screen.findByRole('table', {
    name: 'Keywords in context',
  });
  const rights = () =>
    within(table)
      .getAllByRole('row')
      .map((row) => row.lastElementChild?.textContent);
  expect(rights()).toEqual(['zuletzt', 'allein', 'mitten']);
  await userEvent.click(screen.getByRole('link', {name: 'word after'}));
  expect(rights()).toEqual(['allein', 'mitten', 'zuletzt']);
  expect(screen.getByRole('link', {name: 'word after'})).toHaveAttribute(
    'aria-current',
    'page'
  );
  // the default order isn't marked as current too
  expect(screen.getByRole('link', {name: 'order of hits'})).not.toHaveAttribute(
    'aria-current'
  );
});

// Frequencies

test('counts the hits by a facet in the sidebar', async () => {
  const seen = capture('/search/facets');
  await renderRoute('/search?q=Tod');
  const sidebar = await screen.findByRole('complementary', {
    name: 'Frequencies',
  });
  await userEvent.selectOptions(
    within(sidebar).getByLabelText('Frequency by'),
    'play'
  );
  const link = await within(sidebar).findByRole('link', {
    name: 'Mustertragödie (Mustermann, Maria, 1799)',
  });
  expect(link).toHaveAttribute(
    'href',
    '/search?q=Tod&corpus=test&play=mustermann-mustertragoedie'
  );
  expect(Object.fromEntries(seen[0])).toEqual({
    q: 'Tod',
    facet: 'play',
    limit: '100',
  });
});

test('aggregates the hits by a facet', async () => {
  const seen = capture('/search/facets');
  await renderRoute('/search?q=Tod&report=aggregation');
  const section = await screen.findByRole('region', {name: 'Aggregation'});
  expect(seen[0].get('facet')).toBe('author');
  // the anonymous plays can't be searched for by author
  expect(within(section).getByText('Anonymous').tagName).toBe('SPAN');
  expect(
    within(section).getByRole('link', {name: 'Mustermann, Maria'})
  ).toHaveAttribute('href', '/search?q=Tod&author=Mustermann%2C+Maria');
  await userEvent.click(
    within(section).getByRole('link', {name: 'hits per 10,000 words'})
  );
  // 2 hits in 800 words
  expect(await within(section).findByText('25.00')).toBeInTheDocument();
  expect(within(section).getByText('2 in 800 words')).toBeInTheDocument();
});

test('shows the hits by decade as a time series', async () => {
  const seen = capture('/search/facets');
  await renderRoute('/search?q=Tod&report=timeseries');
  const section = await screen.findByRole('region', {name: 'Time series'});
  expect(seen[0].get('facet')).toBe('decade');
  expect(within(section).getByRole('link', {name: '1790s'})).toHaveAttribute(
    'href',
    '/search?q=Tod&yearFrom=1790&yearTo=1799'
  );
  await userEvent.click(within(section).getByRole('link', {name: 'year'}));
  expect(
    await within(section).findByRole('link', {name: '1799'})
  ).toHaveAttribute(
    'href',
    '/search?q=Tod&interval=year&yearFrom=1799&yearTo=1799'
  );
  expect(seen.map((p) => p.get('facet'))).toEqual(['decade', 'year']);
});

test('lists collocates that lead to proximity searches', async () => {
  const seen = capture('/search/collocations');
  await renderRoute('/search?q=Tod&report=collocation&window=3');
  const section = await screen.findByRole('region', {name: 'Collocation'});
  expect(seen[0].get('window')).toBe('3');
  const links = within(section).getAllByRole('link', {name: 'leben'});
  const href = new URL(links[0].getAttribute('href')!, 'http://localhost');
  expect(href.pathname).toBe('/search');
  expect(href.searchParams.get('q')).toBe('"Tod leben"~3');
});

test('marks the current report tab', async () => {
  await renderRoute('/search?q=Tod&report=kwic');
  const tabs = await screen.findByRole('navigation', {name: 'Reports'});
  expect(
    within(tabs).getByRole('link', {name: 'Keyword in context'})
  ).toHaveAttribute('aria-current', 'page');
  expect(within(tabs).getByRole('link', {name: 'Concordance'})).toHaveAttribute(
    'href',
    '/search?q=Tod'
  );
});
