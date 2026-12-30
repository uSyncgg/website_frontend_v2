import type { ComponentType } from 'react';
import type { StepName } from 'utils/eventFormUrl';
import { BasicsStep } from './BasicsStep';
import { UnbuiltStep } from './UnbuiltStep';
import type { EventForm, SavedField } from './eventForm';

export type Step = {
    name: StepName;
    title: string;
    /** The fields filled in on it, as the API names them. A refused one blocks its Next. */
    fields: SavedField[];
    Content: ComponentType;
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
        'startsAt',
        'timezone',
        'endDate',
    ],
    Content: BasicsStep,
};
const FORMAT: Step = { name: 'format', title: 'Format', fields: [], Content: UnbuiltStep };
const DETAILS: Step = { name: 'details', title: 'Details', fields: [], Content: UnbuiltStep };
const ADMINS: Step = { name: 'admins', title: 'Event admins', fields: [], Content: UnbuiltStep };
const ENTRY_FEE: Step = { name: 'entry-fee', title: 'Entry fee & prize', fields: [], Content: UnbuiltStep };
const REVIEW: Step = { name: 'review', title: 'Review', fields: [], Content: UnbuiltStep };

const LISTED_STEPS = [BASICS, DETAILS, ENTRY_FEE, REVIEW];
const HOSTED_STEPS = [BASICS, FORMAT, DETAILS, ADMINS, ENTRY_FEE, REVIEW];

/** Until the host picks one, the steps both kinds have. */
export const stepsFor = ({ hosting }: EventForm): Step[] => (hosting === 'hosted' ? HOSTED_STEPS : LISTED_STEPS);
