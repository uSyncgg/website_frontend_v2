import { useEffect, useRef, useState } from 'react';
import { getProfile } from 'services/user';
import { isNotFound } from 'utils/apiError';
import type { ProfileSummary } from 'utils/profiles';

/** As the player search gives them. */
export type EventAdmin = Pick<ProfileSummary, 'public_id' | 'username' | 'profile_picture'>;

export type EventAdmins = {
    /** Everyone picked, in order. One whose name isn't known has something to show in its place. */
    players: EventAdmin[];
    /** Whether looking up a name failed for another reason than the profile being gone. */
    hasFailed: boolean;
    lookUpAgain: () => void;
    /** Call it with players whose names are known, so they aren't looked up. */
    remember: (players: EventAdmin[]) => void;
};

type Lookup = EventAdmin | 'gone' | 'failed';

/** Who the picked event admins are. A Draft Event only keeps their profile ids. */
export const useEventAdmins = (profileIds: string[]): EventAdmins => {
    const [lookups, setLookups] = useState<ReadonlyMap<string, Lookup>>(new Map());
    const asked = useRef(new Set<string>());
    const [attempt, setAttempt] = useState(0);

    const keep = (entries: [string, Lookup][]) => setLookups((known) => new Map([...known, ...entries]));

    useEffect(() => {
        profileIds
            .filter((id) => !asked.current.has(id))
            .forEach((id) => {
                asked.current.add(id);
                getProfile(id)
                    .then((profile) => keep([[id, profile]]))
                    .catch((error: unknown) => keep([[id, isNotFound(error) ? 'gone' : 'failed']]));
            });
    }, [profileIds, attempt]);

    return {
        players: profileIds.map((id) => asPlayer(id, lookups.get(id))),
        hasFailed: profileIds.some((id) => lookups.get(id) === 'failed'),
        lookUpAgain: () => {
            const failed = profileIds.filter((id) => lookups.get(id) === 'failed');
            failed.forEach((id) => asked.current.delete(id));
            setLookups((known) => new Map([...known].filter(([id]) => !failed.includes(id))));
            setAttempt(attempt + 1);
        },
        remember: (players) => {
            players.forEach(({ public_id }) => asked.current.add(public_id));
            keep(players.map((player) => [player.public_id, player]));
        },
    };
};

const asPlayer = (id: string, lookup: Lookup | undefined): EventAdmin => {
    if (typeof lookup === 'object') return lookup;
    return { public_id: id, username: lookup ? UNKNOWN[lookup] : 'Loading…', profile_picture: null };
};

// Not possible as usernames, which have no spaces.
const UNKNOWN = { gone: 'Deleted player', failed: 'Unknown player' };
