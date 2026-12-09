import { useCallback } from 'react';
import { getStaffPassEvent, getStaffPassEvents, type PassOrderStatus } from 'services/staffPasses';
import { useAdminRead } from './useAdminAnalytics';

export const useStaffPassEvents = () => useAdminRead(getStaffPassEvents);

export const useStaffPassEvent = (eventId: string, status: PassOrderStatus) => {
    const fetcher = useCallback(() => getStaffPassEvent(eventId, status), [eventId, status]);
    return useAdminRead(fetcher);
};
