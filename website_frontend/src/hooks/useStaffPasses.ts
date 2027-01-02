import { useCallback } from 'react';
import { getStaffPassEvent, getStaffPassEvents, type PassOrderStatus } from 'services/staffPasses';
import { useRead } from './useRead';

export const useStaffPassEvents = () => useRead(getStaffPassEvents);

export const useStaffPassEvent = (eventId: string, status: PassOrderStatus) => {
    const fetcher = useCallback(() => getStaffPassEvent(eventId, status), [eventId, status]);
    return useRead(fetcher);
};
