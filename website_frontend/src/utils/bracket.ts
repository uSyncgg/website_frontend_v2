import type { ApiSchema } from 'types/api';
import { GROUPS_DOUBLE_ELIM } from 'utils/bracketFormats';

export type BuiltBracket = ApiSchema<'BracketView'>;
export type BuiltMatch = BuiltBracket['rounds'][number][number];

type MaybeBuilt = BuiltBracket | null | undefined;

export type SeedingMethod = {
    label: string;
    sort: <Registered extends Pick<ApiSchema<'EntrantOut'>, 'registeredAt'>>(list: Registered[]) => Registered[];
};

type EventWithPlayoff = {
    bracket: { playoff: Pick<ApiSchema<'PlayoffStateOut'>, 'built'> | null } | null;
};

// How brackets are shown. The backend builds every bracket (its Python engine is the only copy
// of the pairing rules) and sends it as `event.bracket.built`:
//   { rounds, losersRounds?, grandFinal?, groups?, standings?, champion?, placements, progress }
// with each match as { id, round, slot, a, b, status, winner, loser, scoreA, scoreB, bestOf, ... }.
// These helpers only name and find things in that structure - they never pair anyone.

// Stands in for "nobody" where a bracket isn't full: a first-round bye, or the loser of a bye
// match dropping into the losers bracket.
export const BYE = '__bye__';
export const isEntrant = (id: string | null | undefined): boolean => !!id && id !== BYE;

// ---- seeding (the order the host submits; the server builds the bracket from it) ----------

// Fisher-Yates; `rand` is injectable so tests can be deterministic.
export const shuffle = <Item>(list: readonly Item[], rand: () => number = Math.random): Item[] => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
};

export const SEEDING_METHODS: Record<'registration' | 'random', SeedingMethod> = {
    registration: {
        label: 'Registration order',
        // @ts-expect-error -- the schema allows a null registeredAt, but the backend always sends one
        sort: (list) => [...list].sort((a, b) => a.registeredAt.localeCompare(b.registeredAt)),
    },
    random: { label: 'Random', sort: (list) => shuffle(list) },
};

// ---- names -------------------------------------------------------------------

// Round 1, Round 2, ... Quarterfinals, Semifinals, Final ("Winners Final" with a prefix).
export const roundName = (round: number, totalRounds: number, prefix = ''): string => {
    const fromEnd = totalRounds - round;
    if (fromEnd === 1) return prefix ? `${prefix} Final` : 'Final';
    if (fromEnd === 2) return 'Semifinals';
    if (fromEnd === 3) return 'Quarterfinals';
    return `Round ${round + 1}`;
};

export const losersRoundName = (round: number, totalRounds: number): string =>
    round === totalRounds - 1 ? 'Losers Final' : `Losers Round ${round + 1}`;

// What a match is called on its own page: "Semifinals", "Losers Round 2", "Grand Final", "Round 3",
// "Group A · Round 1".
export const matchRoundLabel = (format: string, built: BuiltBracket, match: BuiltMatch): string => {
    if (typeof match.group === 'number' && Number.isInteger(match.group)) {
        const group = built.groups?.[match.group];
        if (!group) throw new Error(`Match ${match.id} is in group ${match.group}, which the bracket doesn't have.`);
        return `Group ${group.name} · Round ${match.round + 1}`;
    }
    if (format === 'round_robin' || format === 'swiss') return `Round ${match.round + 1}`;
    if (match.bracket === 'grand') return match.round === 0 ? 'Grand Final' : 'Grand Final Reset';
    if (match.bracket === 'losers') {
        if (!built.losersRounds) throw new Error(`Match ${match.id} is in a losers bracket the bracket doesn't have.`);
        return losersRoundName(match.round, built.losersRounds.length);
    }
    const doubleElim = format === 'double_elim' || format === GROUPS_DOUBLE_ELIM;
    return roundName(match.round, built.rounds.length, doubleElim ? 'Winners' : '');
};

// ---- finding things ------------------------------------------------------------

export const allMatches = (built: MaybeBuilt): BuiltMatch[] => [
    ...(built?.groups ?? []).flatMap((group) => group.rounds.flat()),
    ...(built?.rounds ?? []).flat(),
    ...(built?.losersRounds ?? []).flat(),
    ...(built?.grandFinal ?? []),
];

// Whether every group match of a group stage has a result (none of the other formats has groups).
/** Whether any match has one, after which a listed LAN's bracket can't be reset. */
export const hasResult = ({ matches }: { matches: Record<string, { state: string }> }): boolean =>
    Object.values(matches).some(({ state }) => state === 'complete');

export const groupStageDone = (built: MaybeBuilt): boolean =>
    (built?.groups ?? []).every((group) => group.rounds.flat().every((match) => match.status === 'complete'));

// A group match's result is locked while the group stage's playoff bracket is built (the backend refuses rulings).
export const groupResultLocked = (
    event: EventWithPlayoff | null | undefined,
    match: Pick<BuiltMatch, 'group'> | null | undefined,
): boolean => !!event?.bracket?.playoff?.built && match?.group !== undefined && match?.group !== null;

export const LOCKED_GROUP_RESULT =
    'Group results are locked while the playoff bracket is built. Reset it to change one.';

export const findMatch = (built: MaybeBuilt, matchId: string | undefined): BuiltMatch | null =>
    allMatches(built).find((m) => m.id === matchId) ?? null;

// How many first-round byes a single elimination draft has.
export const firstRoundByes = (built: MaybeBuilt): number =>
    (built?.rounds?.[0] ?? []).filter((m) => m.status === 'bye').length;
