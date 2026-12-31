import type { ComponentType } from 'react';
import type { OwnListedEvent } from 'hooks/useOwnListedEvents';
import type { ListingChanges, ListingToEdit } from 'services/events';
import type { EventFields } from '../EventForm/EventFieldsContext';
import { LAN_EDITOR } from './lanEditor';
import { LEAGUE_EDITOR } from './leagueEditor';
import type { ListingForm } from './listingForm';
import { TOURNAMENT_EDITOR } from './TournamentEditor';

/** What the edit page has for one type of event, besides what every type has. */
export type ListingEditor = {
    /** Its fields under the name and link. */
    Basics: ComponentType;
    /** Its fields under the description. */
    Details?: ComponentType;
    /** Why some of its fields can't be changed, besides a start that has passed. */
    lockedFields?: (listing: ListingToEdit) => EventFields['locked'];
    /** What the owner has to agree to before these changes are saved, each in full sentences. */
    warnings: (listing: ListingToEdit, form: ListingForm, changes: ListingChanges) => string[];
};

/** Null for a type that can't be edited on the site yet. */
const EDITORS: Record<ListingToEdit['eventType'], ListingEditor | null> = {
    tournament: TOURNAMENT_EDITOR,
    lan: LAN_EDITOR,
    convention: LAN_EDITOR,
    league: LEAGUE_EDITOR,
};

export const editorFor = (eventType: ListingToEdit['eventType']): ListingEditor | null => EDITORS[eventType];

/** Whether to offer "Edit": the API allows it, and there's a page for it. */
export const canEditOnSite = ({ canEdit, eventType }: OwnListedEvent): boolean =>
    canEdit && editorFor(eventType) !== null;
