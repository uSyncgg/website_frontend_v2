import type { OwnListedEvent } from 'hooks/useOwnListedEvents';
import { EVENT_TYPES } from 'utils/hostEvents';

export const LISTED_TYPE_LABELS: Record<OwnListedEvent['eventType'], string> = {
    ...EVENT_TYPES,
    convention: 'Convention',
};
