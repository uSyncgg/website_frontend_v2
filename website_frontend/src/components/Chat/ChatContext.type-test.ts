// Type tests for the chat context, checked by `npm run type-check`. Nothing imports this file, so it never ships.
import type { ApiResponse } from 'types/api';
import type { ChatMessage } from 'types/realtime';
import type { Equal, Expect } from 'types/typeTest';
import type { ChatContextValue } from './ChatContext';
import { useChats } from './ChatContext';

type Chat = ApiResponse<'/chats', 'get'>[number];

export type ChatsAreTheChatsResponse = Expect<Equal<ChatContextValue['chats'], Chat[]>>;

export type OpenChatIsOneOfTheChats = Expect<Equal<ChatContextValue['openChatData'], Chat | null>>;

// Live and fetched messages share one type, so the open chat's messages are either.
export type MessagesAreChatMessages = Expect<Equal<ChatContextValue['messages'], ChatMessage[] | undefined>>;

// Joining or calling an admin hands back a chat that showChat adds.
export type ShowChatTakesAJoinedChat = Expect<
    Equal<
        Parameters<ChatContextValue['showChat']>[0],
        ApiResponse<'/brackets/{event_id}/matches/{match_id}/chat/join', 'post'>
    >
>;

// Outside a ChatProvider, send resolves to null.
export type SendGivesTheSentMessage = Expect<Equal<ReturnType<ChatContextValue['send']>, Promise<ChatMessage | null>>>;

export type OpenIdIsAChatId = Expect<Equal<ChatContextValue['openId'], Chat['id'] | null>>;

export type ReadersAlwaysGetChats = Expect<Equal<ReturnType<typeof useChats>, ChatContextValue>>;

// @ts-expect-error A chat id is a string, so opening chat 3 is a type error.
export const openChatThree = (chats: ChatContextValue) => chats.openChat(3);
