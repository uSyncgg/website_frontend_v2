import type { SavedDraftFields } from 'services/eventDrafts';
import type { ListingChanges, ListingToEdit } from 'services/events';
import { eventFormFromSaved, readEventForm } from '../EventForm/eventForm';
import type { EventForm, SkillLevel } from '../EventForm/eventForm';
import { isSameValue, keysIn, pickFields } from '../EventForm/savedFields';
import type { FieldName, UnsavedFields } from '../EventForm/savedFields';

// A listed event's current values as the event form's state, and what to send of it once it's edited.

/** The event form's state, and what isn't asked when posting an event. */
export type ListingForm = EventForm & {
    /** Staff-written bullets, one on each line. */
    details: string;
    feeDetails: string;
};

type ListingReading = { values: ListingChanges; unsaved: UnsavedFields };

// Every level, so that a new one has to be added here.
const SKILL_LEVELS: Record<SkillLevel, true> = {
    Novice: true,
    Amateur: true,
    Expert: true,
    Agent: true,
    Master: true,
    Challenger: true,
};
const isSkillLevel = (skill: string): skill is SkillLevel => skill in SKILL_LEVELS;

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
    };
};

const readListingForm = (form: ListingForm): ListingReading => {
    const { values, unsaved } = readEventForm(form);
    return { values: { ...values, details: linesOf(form.details), feeDetails: linesOf(form.feeDetails) }, unsaved };
};

const linesOf = (text: string): string[] =>
    text
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

export type ListingEdit = {
    changes: ListingChanges;
    /** What was typed that can't be sent. */
    problems: UnsavedFields;
};

/**
 * What the owner changed. It's compared with how the form read the event before, not with the event itself: an
 * older one can have values that today's rules refuse, and those must not get in the way of another change.
 */
export const listingEdit = (listing: ListingToEdit, form: ListingForm): ListingEdit => {
    const formBefore = listingFormFrom(listing);
    const before = readListingForm(formBefore);
    const { values, unsaved } = readListingForm(form);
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
