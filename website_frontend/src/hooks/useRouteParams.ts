import { useParams, type Params, type PathParam } from 'react-router';

// An optional param can be missing on a page that works, so it can't be given as a string.
type WithoutOptionalParams<Pattern extends string> = Pattern extends `${string}?${string}` ? never : Pattern;

function assertHasParams<Pattern extends string>(
    params: Params,
    pattern: Pattern,
): asserts params is Record<PathParam<Pattern>, string> {
    const names = pattern
        .split('/')
        .filter((segment) => segment === '*' || segment.startsWith(':'))
        .map((segment) => segment.replace(':', ''));
    const missing = names.find((name) => params[name] === undefined);
    if (missing) throw new Error(`The route ${pattern} has no "${missing}" in this address.`);
}

/** The params of the page's own route, given its pattern from `ROUTE_PATHS`. Throws if the page is on another route. */
export const useRouteParams = <Pattern extends string>(pattern: Pattern & WithoutOptionalParams<Pattern>) => {
    const params = useParams();
    assertHasParams<Pattern>(params, pattern);
    return params;
};
