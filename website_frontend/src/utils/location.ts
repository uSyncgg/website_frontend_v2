// LAN event locations are stored as "City, State" (e.g. "Richmond, VA").
// This pulls just the state/province portion for state-level filtering.
// @ts-expect-error -- pop() can return undefined, but split() always gives at least one item
export const getStateFromLocation = (location: string | null | undefined) => (location || '').split(',').pop().trim();
