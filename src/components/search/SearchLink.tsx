import type {ComponentProps} from 'react';
import {Link} from '@tanstack/react-router';
import type {SearchQuery} from './query';

type Props = Omit<
  ComponentProps<typeof Link>,
  'to' | 'search' | 'activeOptions'
> & {
  search: SearchQuery;
};

/**
 * A link to another state of the search page. Only a link to exactly the
 * current state counts as active: by default the router also marks links
 * whose parameters are a subset of the current ones (removing a filter,
 * the default sort order) as the current page.
 */
export default function SearchLink({search, ...props}: Props) {
  return (
    <Link
      to="/search"
      // the wrapper loses the route's own search type; validateSearch keeps
      // the state well-formed
      search={search as never}
      activeOptions={{exact: true, includeSearch: true}}
      {...props}
    />
  );
}
