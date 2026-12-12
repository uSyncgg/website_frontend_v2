import { useCallback } from 'react';
import {
    getStaffPassEntrants,
    getStaffPassEvent,
    getStaffPassEvents,
    type PassOrderStatus,
} from 'services/staffPasses';
import { useAdminRead } from './useAdminAnalytics';

export const useStaffPassEvents = () => useAdminRead(getStaffPassEvents);

export const useStaffPassEvent = (eventId: string, status: PassOrderStatus) => {
    const fetcher = useCallback(() => getStaffPassEvent(eventId, status), [eventId, status]);
    return useAdminRead(fetcher);
};

// Each load reconciles the entrants with the paid pass orders on the backend.
export const useStaffPassEntrants = (eventId: string) => {
    const fetcher = useCallback(() => getStaffPassEntrants(eventId), [eventId]);
    return useAdminRead(fetcher);
};
