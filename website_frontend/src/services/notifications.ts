import apiClient from './apiClient';
import { supabase } from './supabaseClient';
import type { ApiResponse, ApiSchema } from 'types/api';
import type { NotificationRow } from 'types/realtime';

// Whatever a listener returns is ignored, so one that starts a request (the chat list's refresh) can return its promise.
type NotificationListener = (notification: NotificationRow) => unknown;

// The navbar bell's notifications. What each one says is in utils/notificationCatalog. A notification
// stays in the bell until you act on it ("Go to ...") or dismiss it; both mark it read, which hides
// it. Read ones are deleted by the server 90 days on.
// Team and admin invites aren't notifications: the invite itself is the bell item.

// Unread notifications, newest first.
export const getNotifications = () =>
    apiClient
        .get<ApiResponse<'/notifications', 'get'>>('/notifications')
        .then((res) => res.data.filter((n) => !n.read));

// Marks the given ids read (or all of them).
export const markNotificationsRead = (ids: ApiSchema<'NotificationsRead'>['ids'] = null) =>
    apiClient.post<ApiResponse<'/notifications/read', 'post'>>('/notifications/read', { ids }).then((res) => res.data);

// Other parts of the site that react to new notifications (the chat list reloads on
// match_ready) listen here instead of opening a second Realtime subscription. Returns an
// unsubscribe function.
const listeners = new Set<NotificationListener>();
export const onNotification = (fn: NotificationListener) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
};

// New notifications as they're created, over Supabase Realtime. Row Level Security on the
// notifications table only lets a signed-in user read their own rows, so the subscription only
// ever delivers this account's notifications (the filter just saves Supabase some work).
// Returns an unsubscribe function.
export const subscribeToNotifications = (accountId: string, onNew: NotificationListener) => {
    const channel = supabase
        .channel(`notifications:${accountId}`)
        .on<NotificationRow>(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'notifications', filter: `account_id=eq.${accountId}` },
            (payload) => {
                onNew(payload.new);
                listeners.forEach((fn) => fn(payload.new));
            },
        )
        .subscribe();
    return () => {
        void supabase.removeChannel(channel);
    };
};
