import { useEffect, useState, type DependencyList } from 'react';
import {
    getLeagueEvents,
    getLanEvents,
    getWagerEvents,
    getXpEvents,
    getLeagueChildren,
    getEventByPath,
    getLanInformation,
    getLeagueInformation,
    getTournamentInformation,
    getListedTournaments,
    getVerifiedEvents,
    getAllLans,
    getVerifiedEventsByType,
} from 'services/events';
import { LAN_GROUPS } from 'data/lanMarkers';
import { useAuth } from './UseAuth/useAuth';

export function useAsync<T>(
    fetchFn: () => Promise<T>,
    deps: DependencyList,
    { skip = false }: { skip?: boolean } = {},
) {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<unknown>(null);

    useEffect(() => {
        // Stay in the loading state until the caller is ready to fetch.
        if (skip) return;
        // Clear the previous result so a stale error (e.g. a 404) or old data
        // doesn't carry over when deps change, and ignore responses that arrive
        // after deps have moved on.
        let cancelled = false;
        setLoading(true);
        setError(null);
        setData(null);
        fetchFn()
            .then((result) => {
                if (!cancelled) setData(result);
            })
            .catch((err: unknown) => {
                if (!cancelled) setError(err);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [...deps, skip]);

    return { data, loading, error };
}

// Event payloads only include `details` for signed-in viewers, so wait for the
// session to resolve before fetching (otherwise signed-in users fetch twice and
// briefly see the locked state), and refetch when the signed-in user changes.
// Keyed on the user id, not the token, so token refreshes don't refetch.
function useEventsAsync<T>(fetchFn: () => Promise<T>, deps: DependencyList) {
    const { session, loading: authLoading } = useAuth();
    return useAsync(fetchFn, [...deps, session?.user?.id], { skip: authLoading });
}

export function useLeagueEvents(game: string) {
    return useEventsAsync(() => getLeagueEvents({ game }), [game]);
}

export function useLanEvents(game: string) {
    return useEventsAsync(() => getLanEvents({ game }), [game]);
}

export function useAllLans() {
    return useEventsAsync(() => getAllLans(), []);
}

// Fetches LAN events across every game with a LANs section, plus conventions (one
// request each, in parallel) and tags each event with the game it came from, since
// the per-game payload doesn't otherwise carry it. A single game's request
// failing doesn't blank the rest of the map.
export function useAllLanEvents() {
    return useEventsAsync(
        () =>
            Promise.all(
                LAN_GROUPS.map(({ name: game }) =>
                    getLanEvents({ game })
                        .then((events) => events.map((event) => ({ ...event, game })))
                        .catch(() => []),
                ),
            ).then((results) => results.flat()),
        [],
    );
}

export function useWagerEvents(game: string) {
    return useEventsAsync(() => getWagerEvents({ game }), [game]);
}

export function useXpEvents(game: string) {
    return useEventsAsync(() => getXpEvents({ game }), [game]);
}

export function useEventByPath(eventType: string, game: string, path: string) {
    return useEventsAsync(() => getEventByPath({ event_type: eventType, game, path }), [eventType, game, path]);
}

export function useLanInfo(path: string) {
    return useEventsAsync(() => getLanInformation({ path }), [path]);
}

export function useTournamentInfo(path: string) {
    return useEventsAsync(() => getTournamentInformation({ path }), [path]);
}

// The same for every viewer, so it doesn't wait for the session.
export function useListedTournaments(game: string) {
    return useAsync(() => getListedTournaments({ game }), [game]);
}

export function useLeagueInfo(game: string, path: string) {
    return useEventsAsync(() => getLeagueInformation({ game, path }), [game, path]);
}

export function useLeagueChildren(game: string, parent: string) {
    return useEventsAsync(() => getLeagueChildren({ game, parent }), [game, parent]);
}

export function useVerifiedEvents(game: string) {
    return useEventsAsync(() => getVerifiedEvents({ game }), [game]);
}

export function useVerifiedEventsByType(event_type: string) {
    return useEventsAsync(() => getVerifiedEventsByType({ event_type }), [event_type]);
}

// Verified events for a fixed set of games, fetched in parallel (one request
// per game), keyed back by game name. A single game's request failing just
// drops that game's data rather than blanking the rest. `games` should be a
// stable reference (e.g. derived from a static catalog) since it's used as
// the effect dependency.
export function useVerifiedEventsByGame(games: readonly string[]) {
    return useEventsAsync(
        () =>
            Promise.all(games.map((game) => getVerifiedEvents({ game }).catch(() => null))).then((results) =>
                Object.fromEntries(games.map((game, i) => [game, results[i]])),
            ),
        [games],
    );
}
