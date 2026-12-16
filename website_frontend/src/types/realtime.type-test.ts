// Type tests for the realtime payload types, checked by `npm run type-check`. Nothing imports this file, so it never ships.
import type { ApiResponse } from './api';
import type { ChatBroadcastMessage, ChatMessage, NotificationRow } from './realtime';
import type { Equal, Expect } from './typeTest';

// The backend broadcasts the same object the chat messages endpoint returns, so live and fetched messages share a type.
export type BroadcastMessageIsAFetchedMessage = Expect<
    Equal<ChatMessage, ApiResponse<'/chats/{chat_id}/messages', 'get'>[number]>
>;

export type BroadcastCarriesTheMessage = Expect<Equal<ChatBroadcastMessage['message'], ChatMessage>>;

// The notifications endpoint returns the row's data as stored, so live and fetched notifications share a type.
export type NotificationRowSharesTheApiData = Expect<
    Equal<NotificationRow['data'], ApiResponse<'/notifications', 'get'>[number]['data']>
>;

export const insertedNotification: NotificationRow = {
    id: '3f1c9a52-6a43-4c8e-9a1e-2f4b6d8e0c11',
    account_id: '7d2e4b18-0f5a-4c3b-8e6d-1a9c2b3d4e5f',
    type: 'match_ready',
    data: { event_id: 'evt-abc', event_name: 'Winter Cup', match_id: 'R1M2' },
    read: false,
    created_at: '2026-12-14T18:30:00+00:00',
    read_at: null,
};
