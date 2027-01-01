import type { ComponentType } from 'react';
import type { StepName } from 'utils/eventFormUrl';
import { AdminsStep, AdminsSummary } from './AdminsStep';
import { BasicsStep, BasicsSummary } from './BasicsStep';
import { DetailsStep, DetailsSummary } from './DetailsStep';
import { EntryFeeStep, EntryFeeSummary } from './EntryFeeStep';
import { FormatStep, FormatSummary } from './FormatStep';
import { ReviewStep } from './ReviewStep';
import type { EventForm } from './eventForm';
import type { SavedField } from './savedFields';

export type Step = {
    name: StepName;
    title: string;
    /**
     * The fields filled in on it, as the API names them. A refused one blocks its Next, and a problem
     * with one marks it as unfinished. A field on several steps belongs to the first.
     */
    fields: SavedField[];
    Content: ComponentType;
    /** Its SummaryRows in Review. */
    Summary?: ComponentType;
};

const BASICS: Step = {
    name: 'basics',
    title: 'Basics',
    fields: [
        'hostProfile',
        'hosting',
        'eventType',
        'name',
        'externalUrl',
        'game',
        'teamSize',
        'address',
        'city',
        'state',
        'startsAt',
        'timezone',
        'endDate',
    ],
    Content: BasicsStep,
    Summary: BasicsSummary,
};
export const FORMAT: Step = {
    name: 'format',
    title: 'Format',
    fields: [
        'gameTitle',
        'gameMode',
        'ruleset',
        'platform',
        'restrictions',
        'format',
        'bestOf',
        'finalBestOf',
        'maxEntrants',
        'minEntrants',
        'noShowMinutes',
    ],
    Content: FormatStep,
    Summary: FormatSummary,
};
export const DETAILS: Step = {
    name: 'details',
    title: 'Details',
    fields: ['description', 'bestOf', 'gameTitle', 'gameMode', 'regions', 'platform', 'skills', 'signupForm'],
    Content: DetailsStep,
    Summary: DetailsSummary,
};
export const ADMINS: Step = {
    name: 'admins',
    title: 'Event admins',
    fields: ['admins'],
    Content: AdminsStep,
    Summary: AdminsSummary,
};
export const ENTRY_FEE: Step = {
    name: 'entry-fee',
    title: 'Entry fee & prize',
    fields: [
        'entryFeeCents',
        'prizeBasis',
        'prizeCents',
        'prizeFunding',
        'prize',
        'guaranteeCents',
        'hostCutBps',
        'payoutStructure',
    ],
    Content: EntryFeeStep,
    Summary: EntryFeeSummary,
};
export const REVIEW: Step = { name: 'review', title: 'Review', fields: [], Content: ReviewStep };

const LISTED_STEPS = [BASICS, DETAILS, ENTRY_FEE, REVIEW];
const HOSTED_STEPS = [BASICS, FORMAT, DETAILS, ADMINS, ENTRY_FEE, REVIEW];

/** Until the host picks one, the steps both kinds have. */
export const stepsFor = ({ hosting }: EventForm): Step[] => (hosting === 'hosted' ? HOSTED_STEPS : LISTED_STEPS);
