import type { SavedDraftFields } from 'services/eventDrafts';
import type { ListingChanges, ListingToEdit } from 'services/events';
import { SKILL_LEVELS } from 'utils/matchSettings';
import { browserTimezone } from 'utils/zonedTime';
import { dayProblem, eventFormFromSaved, readEventForm } from '../EventForm/eventForm';
import type { EventForm, SkillLevel } from '../EventForm/eventForm';
import { isSameValue, keysIn, pickFields } from '../EventForm/savedFields';
import type { FieldName, UnsavedField } from '../EventForm/savedFields';

// A listed event's current values as the event form's state, and what to send of it once it's edited.

/** The event form's state, and what isn't asked when posting an event. */
export type ListingForm = EventForm & {
    /** Staff-written bullets, one on each line. */
    details: string;
    feeDetails: string;
    // Only a league has these. Its start is a day, so `startTime` stays empty.
    seasons: Season[];
    region: string;
    leagueType: LeagueType | '';
};

export type Season = ListingToEdit['seasons'][number];
export type LeagueType = NonNullable<ListingToEdit['leagueType']>;

type ListingProblems = Partial<Record<FieldName, UnsavedField>>;
type ListingReading = { values: ListingChanges; unsaved: ListingProblems };

/** What the API reads a league's dates in when it has no timezone. */
const DEFAULT_LEAGUE_TIMEZONE = 'America/New_York';

const isSkillLevel = (skill: string): skill is SkillLevel => SKILL_LEVELS.some((level) => level === skill);

/** The skill levels of an older tournament that can't be picked any more. The form can't show them. */
export const formerSkillLevels = ({ skills }: ListingToEdit): string[] =>
    skills.filter((skill) => !isSkillLevel(skill));

export const listingFormFrom = (listing: ListingToEdit): ListingForm => {
    const { eventType, bannerImg, headerImg } = listing;
    const saved: SavedDraftFields = {
        hosting: 'listed',
        eventType,
        name: listing.name,
        description: listing.description,
        externalUrl: listing.externalUrl,
        game: listing.game,
        teamSize: listing.teamSize,
        startsAt: listing.startsAt,
        endDate: listing.endDate,
        timezone: listing.timezone,
        address: listing.address,
        city: listing.city,
        state: listing.state,
        gameTitle: listing.gameTitle,
        gameMode: listing.gameMode,
        platform: listing.platform,
        bestOf: listing.bestOf,
        regions: listing.regions,
        skills: listing.skills.filter(isSkillLevel),
        entryFeeCents: listing.entryFeeCents,
        prizeCents: listing.prizeCents,
        prizeBasis: listing.prizeBasis,
        bannerImg,
        headerImg,
    };
    return {
        ...eventFormFromSaved(saved),
        details: listing.details.join('\n'),
        feeDetails: listing.feeDetails.join('\n'),
        seasons: listing.seasons,
        region: listing.region ?? '',
        leagueType: listing.leagueType ?? '',
        ...(listing.eventType === 'league' ? leagueDatesFrom(listing) : {}),
    };
};

/** The last season's dates are left out: its page no longer shows them, and the next season needs its own. */
const leagueDatesFrom = ({
    betweenSeasons,
    startDate,
    endDate,
    timezone,
}: ListingToEdit): Pick<ListingForm, 'startDate' | 'lastDay' | 'timezone'> => ({
    startDate: betweenSeasons ? '' : (startDate ?? ''),
    lastDay: betweenSeasons ? '' : (endDate ?? ''),
    timezone: timezone ?? (startDate ? DEFAULT_LEAGUE_TIMEZONE : ''),
});

/** The timezone a league's dates are in: the browser's, until its first dates are saved with one. */
export const leagueTimezone = ({ timezone }: Pick<ListingForm, 'timezone'>): string => timezone || browserTimezone();

const readListingForm = (listing: ListingToEdit, form: ListingForm): ListingReading => {
    const { values, unsaved } = readEventForm(form);
    const bullets = { details: linesOf(form.details), feeDetails: linesOf(form.feeDetails) };
    if (listing.eventType !== 'league') return { values: { ...values, ...bullets }, unsaved };
    const league = readLeague(listing, form);
    return { values: { ...values, ...bullets, ...league.values }, unsaved: { ...unsaved, ...league.unsaved } };
};

const readLeague = ({ betweenSeasons }: ListingToEdit, form: ListingForm): ListingReading => {
    const { startDate, lastDay } = form;
    const startProblem =
        dayProblem(startDate) || (betweenSeasons && lastDay && !startDate && "Add the next season's start date too.");
    const lastDayProblem =
        dayProblem(lastDay) || (betweenSeasons && startDate && !lastDay && "Add the next season's last day too.");
    const unsaved: ListingProblems = {};
    if (startProblem) unsaved.startDate = { reason: startProblem, isRefused: true };
    if (lastDayProblem) unsaved.endDate = { reason: lastDayProblem, isRefused: true };
    return {
        values: {
            seasons: form.seasons,
            startDate: startDate || null,
            endDate: lastDay || null,
            timezone: startDate ? leagueTimezone(form) : form.timezone || null,
            region: form.region.trim() || null,
            leagueType: form.leagueType || null,
            teamSize: form.teamSize.trim() || null,
        },
        unsaved,
    };
};

const linesOf = (text: string): string[] =>
    text
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

export type ListingEdit = {
    changes: ListingChanges;
    /** What was typed that can't be sent. */
    problems: ListingProblems;
};

/**
 * What the owner changed. It's compared with how the form read the event before, not with the event itself: an
 * older one can have values that today's rules refuse, and those must not get in the way of another change.
 */
export const listingEdit = (listing: ListingToEdit, form: ListingForm): ListingEdit => {
    const formBefore = listingFormFrom(listing);
    const before = readListingForm(listing, formBefore);
    const { values, unsaved } = readListingForm(listing, form);
    const changes = pickFields(values, (field) => !isSameValue(field, values[field], before.values[field]));
    // An older tournament can be without a timezone, and its last day needs the one its start is shown in.
    if (('startsAt' in changes || 'endDate' in changes) && values.timezone && values.timezone !== listing.timezone) {
        changes.timezone = values.timezone;
    }
    // Only a field typed in as it's sent can start out with a problem: a link or a city.
    const isAsItWas = (field: FieldName) =>
        field in before.unsaved && keysIn(form).some((key) => key === field && form[key] === formBefore[key]);
    return { changes, problems: pickFields(unsaved, (field) => !isAsItWas(field)) };
};
