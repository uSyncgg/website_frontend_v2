import type { ApiSchema } from './api';

// What arrives over Supabase Realtime, for the chat and notification services.

// The backend broadcasts the same object the chat messages endpoint returns (ADR backend-0002).
export type ChatMessage = ApiSchema<'ChatMessageOut'>;

// The payload of a 'message' Broadcast on the private channel chat:{id}.
export type ChatBroadcastMessage = {
    type: 'message';
    message: ChatMessage;
};

// A notifications table row, as Postgres Changes delivers it on INSERT. A database row, not an API model, so it's
// written by hand. `data` stays loose until #129 types the notification API's data; then both share that definition.
export type NotificationRow = {
    id: string;
    account_id: string;
    type: string;
    data: Record<string, unknown>;
    read: boolean;
    created_at: string;
    read_at: string | null;
};
