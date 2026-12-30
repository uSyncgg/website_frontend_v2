import type { DraftFields, SavedDraftFields } from 'services/eventDrafts';
import { TOURNAMENT_GAME_KEY } from 'utils/hostEvents';
import { browserTimezone, localStartIn, startAt } from 'utils/zonedTime';

// Turns a saved form into the event form's state and back. Everything a saved field needs to be
// shown and typed into is decided here, so the steps never see the API's shapes.

export type SavedField = keyof DraftFields;
export type EventHosting = NonNullable<DraftFields['hosting']>;
export type DraftEventType = NonNullable<DraftFields['eventType']>;

/** What the host sees and types, saveable or not. '' is a field with nothing in it. */
export type EventForm = {
    hostProfile: string;
    hosting: EventHosting | '';
    eventType: DraftEventType | '';
    name: string;
    externalUrl: string;
    /** What the host picked. A tournament's game is fixed, so this only counts for other types. */
    game: string;
    teamSize: string;
    startDate: string;
    startTime: string;
    /** '' until one is saved or entered. Use startTimezone to read it. */
    timezone: string;
    /** Only asked for tournaments: everything else always has a last day. */
    runsSeveralDays: boolean;
    lastDay: string;
};

/** Why something in the form can't be saved. Only a value the API would refuse is refused. */
export type UnsavedField = { reason: string; isRefused: boolean };
export type UnsavedFields = Partial<Record<SavedField, UnsavedField>>;

/** Fields in neither are kept as they're saved. */
export type EventFormReading = { values: DraftFields; unsaved: UnsavedFields };

// The API's limits (its schemas/brackets.py and schemas/event_drafts.py), so a value it would
// refuse is explained without sending it. It still checks everything itself.
export const MAX_NAME_LENGTH = 80;
const MAX_LINK_LENGTH = 2048;
const FIRST_YEAR = 2000;
const LAST_YEAR = 2100;

export const blankEventForm = ({
    hostProfile,
    eventType = '',
    game = '',
}: Pick<EventForm, 'hostProfile'> & Partial<Pick<EventForm, 'eventType' | 'game'>>): EventForm => ({
    hostProfile,
    hosting: '',
    eventType,
    name: '',
    externalUrl: '',
    game,
    teamSize: '',
    startDate: '',
    startTime: '',
    timezone: '',
    runsSeveralDays: false,
    lastDay: '',
});

export const eventFormFromSaved = (saved: SavedDraftFields): EventForm => {
    const timezone = saved.timezone ?? '';
    const start = saved.startsAt ? localStartIn(saved.startsAt, timezone || browserTimezone()) : { date: '', time: '' };
    return {
        hostProfile: saved.hostProfile ?? '',
        hosting: saved.hosting ?? '',
        eventType: saved.eventType ?? '',
        name: saved.name ?? '',
        externalUrl: saved.externalUrl ?? '',
        game: saved.game ?? '',
        teamSize: saved.teamSize ?? '',
        startDate: start.date,
        startTime: start.time,
        timezone,
        runsSeveralDays: !!saved.endDate,
        lastDay: saved.endDate ?? '',
    };
};

/** The timezone the start is entered in, or '' while it isn't known. */
export const startTimezone = (form: EventForm): string =>
    form.timezone || (form.eventType === 'tournament' ? browserTimezone() : '');

export const readEventForm = (form: EventForm): EventFormReading => {
    const isTournament = form.eventType === 'tournament';
    const values: DraftFields = {
        hostProfile: form.hostProfile || null,
        hosting: form.hosting || null,
        eventType: form.eventType || null,
        name: form.name.trim() || null,
        game: (isTournament ? TOURNAMENT_GAME_KEY : form.game) || null,
        teamSize: form.teamSize || null,
    };
    const unsaved: UnsavedFields = {};
    const refuse = (field: SavedField, reason: string) => {
        unsaved[field] = { reason, isRefused: true };
    };
    const leaveOut = (field: SavedField, reason: string) => {
        unsaved[field] = { reason, isRefused: false };
    };

    // Hidden from a hosted event, so a problem with it could never be seen or fixed.
    if (form.hosting !== 'hosted') {
        const link = form.externalUrl.trim();
        const problem = link && linkProblem(link);
        if (problem) refuse('externalUrl', problem);
        else values.externalUrl = link || null;
    }

    const timezone = startTimezone(form);
    if (!form.startDate && !form.startTime) {
        values.startsAt = null;
        values.timezone = form.timezone || null;
    } else if (!form.startTime) {
        leaveOut('startsAt', "Add a start time too. The date isn't saved without it.");
    } else if (!form.startDate) {
        leaveOut('startsAt', "Add a start date too. The time isn't saved without it.");
    } else if (dayProblem(form.startDate)) {
        refuse('startsAt', dayProblem(form.startDate));
    } else if (timezone) {
        values.startsAt = startAt({ date: form.startDate, time: form.startTime }, timezone);
        values.timezone = timezone;
    }

    if (isTournament && !form.runsSeveralDays) values.endDate = null;
    else if (dayProblem(form.lastDay)) refuse('endDate', dayProblem(form.lastDay));
    else if (isTournament && !form.lastDay) leaveOut('endDate', 'Add the last day.');
    else values.endDate = form.lastDay || null;

    return { values, unsaved };
};

/** The values that differ from what's saved, with a null for each one that was emptied. */
export const changedFields = (values: DraftFields, saved: SavedDraftFields): DraftFields => {
    const changed = pickFields(values, (field) => !isSameValue(field, values[field], saved[field]));
    // Together, or the local time couldn't be worked out again on another device.
    return 'startsAt' in changed && 'timezone' in values ? { ...changed, timezone: values.timezone } : changed;
};

export const keysIn = <Fields extends object>(fields: Fields): Extract<keyof Fields, string>[] =>
    Object.keys(fields).filter((key): key is Extract<keyof Fields, string> => key in fields);

/** Copies one field, so both sides keep its own type. */
export const copyField = <Fields, Field extends keyof Fields>(from: Fields, to: Fields, field: Field): void => {
    to[field] = from[field];
};

export const pickFields = (fields: DraftFields, isPicked: (field: SavedField) => boolean): DraftFields => {
    const picked: DraftFields = {};
    keysIn(fields)
        .filter(isPicked)
        .forEach((field) => copyField(fields, picked, field));
    return picked;
};

export const isSameValue = (field: SavedField, one: unknown, other: unknown): boolean =>
    // The API writes the same moment differently than toISOString does.
    field === 'startsAt' && typeof one === 'string' && typeof other === 'string'
        ? Date.parse(one) === Date.parse(other)
        : JSON.stringify(one ?? null) === JSON.stringify(other ?? null);

const isFullHttpsLink = (link: string): boolean => {
    try {
        return /^https:\/\/\S+$/i.test(link) && new URL(link).hostname.includes('.');
    } catch {
        return false;
    }
};

const linkProblem = (link: string): string => {
    if (!isFullHttpsLink(link)) return 'Enter a full link that starts with https://.';
    return link.length > MAX_LINK_LENGTH ? `Use a link of up to ${MAX_LINK_LENGTH} characters.` : '';
};

const dayProblem = (day: string): string => {
    const year = Number(day.split('-')[0]);
    return day && (year < FIRST_YEAR || year > LAST_YEAR) ? `Pick a date between ${FIRST_YEAR} and ${LAST_YEAR}.` : '';
};
