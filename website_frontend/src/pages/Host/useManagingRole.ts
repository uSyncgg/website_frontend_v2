import { useCurrentUser } from 'hooks';
import type { HostedEvent } from 'services/brackets';

export type ManagingRole = 'owner' | 'event_admin' | 'staff';

/**
 * The role the signed-in account runs an event in, for an event it can manage. Null until its own profiles
 * are loaded, and if they can't be: an event admin must not be taken for uSync staff.
 */
export const useManagingRole = (event: Pick<HostedEvent, 'isEventOwner' | 'admins'>): ManagingRole | null => {
    const { status, profiles } = useCurrentUser();
    if (event.isEventOwner) return 'owner';
    if (status !== 'complete') return null;
    // The API has no flag for staff. It lets only these three manage an event, so staff are who's left.
    const isEventAdmin = event.admins.some(
        (admin) => admin.status === 'accepted' && profiles.some(({ public_id }) => public_id === admin.public_id),
    );
    return isEventAdmin ? 'event_admin' : 'staff';
};
