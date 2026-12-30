import type { HostedEvent } from 'services/brackets';
import { POSTABLE_EVENT_TYPES, TOURNAMENT_GAME_KEY } from 'utils/hostEvents';
import { browserTimezone, localStartIn } from 'utils/zonedTime';
import { PLAYER_FIELD_OPTIONS } from '../hostedEventDefaults';
import { eventFormFromSaved } from './eventForm';
import type { EventForm } from './eventForm';

// What a new event takes over from one its host ran before, and what it can't.

/**
 * A new event's form, filled in from one hosted before. The date and images are left out, and so is
 * anything a new event can't have. `address` is the event's own as its host typed it, if it has one.
 */
export const eventFormFromHosted = (
    event: HostedEvent,
    { hostProfile, address }: { hostProfile: string; address: string | null },
): EventForm => {
    const eventType = POSTABLE_EVENT_TYPES.find((type) => type === event.eventType) ?? null;
    // Older tournaments can be for another game, and the form has no field to change its picks in.
    const hasOtherGame = eventType === 'tournament' && event.gameKey !== TOURNAMENT_GAME_KEY;
    const { playerFields = [], questions = [] } = event.signupForm;
    const { prizeFunding, guaranteeCents, hostCutBps, payoutStructure } = event.money;
    const form = eventFormFromSaved({
        hostProfile,
        hosting: 'hosted',
        eventType,
        name: event.name,
        description: event.description,
        game: event.gameKey,
        gameTitle: hasOtherGame ? null : event.gameTitleKey,
        gameMode: hasOtherGame ? null : event.gameModeKey,
        ruleset: hasOtherGame ? null : event.ruleset?.key,
        teamSize: event.teamSize,
        platform: event.platform,
        restrictions: event.restrictions,
        format: event.format,
        bestOf: event.bestOf,
        finalBestOf: event.finalBestOf,
        maxEntrants: event.maxEntrants,
        minEntrants: event.minEntrants,
        noShowMinutes: event.noShowMinutes,
        signupForm: { playerFields: playerFields.filter((field) => PLAYER_FIELD_OPTIONS.includes(field)), questions },
        admins: event.admins.filter(({ status }) => status === 'accepted').map(({ public_id }) => public_id),
        address,
        // A LAN's comes with the match picked for its address.
        timezone: eventType === 'tournament' ? event.timezone : null,
        entryFeeCents: whyFeeNotCopied(event) ? null : (event.money.entryFeeCents ?? 0),
        prizeFunding: PRIZE_FUNDINGS.find((funding) => funding === prizeFunding),
        guaranteeCents,
        hostCutBps,
        payoutStructure,
        prize: event.prize,
    });
    const timezone = localTimezoneOf(event);
    return { ...form, startTime: timezone ? localStartIn(event.startsAt, timezone).time : '' };
};

const PRIZE_FUNDINGS = ['guaranteed', 'entry_funded'] as const;

/**
 * The timezone a hosted event's time of day is in, or null if nobody can say: an older LAN's venue has
 * none, and the browser can be anywhere.
 */
export const localTimezoneOf = ({ timezone, eventType }: Pick<HostedEvent, 'timezone' | 'eventType'>): string | null =>
    timezone ?? (eventType === 'lan' ? null : browserTimezone());

/** Why a new event can't start with an earlier one's entry fee, or null if it can. */
export const whyFeeNotCopied = ({
    payments,
    money,
    entryFee,
}: Pick<HostedEvent, 'payments' | 'money' | 'entryFee'>): 'sold passes' | 'only text' | null => {
    if (payments.enabled) return 'sold passes';
    // As text it's one uSync didn't collect, and only "Free" says there was none.
    return !money.entryFeeCents && !['', 'Free'].includes(entryFee.trim()) ? 'only text' : null;
};
