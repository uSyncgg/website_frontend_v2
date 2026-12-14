// Type tests for the chat context, checked by `npm run type-check`. Nothing imports this file, so it never ships.
import type { ApiResponse } from 'types/api';
import type { ChatMessage } from 'types/realtime';
import type { Chats } from './ChatContext';
import { useChats } from './ChatContext';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Expect<T extends true> = T;

type Chat = ApiResponse<'/chats', 'get'>[number];

export type ChatsAreTheChatsResponse = Expect<Equal<Chats['chats'], Chat[]>>;

export type OpenChatIsOneOfTheChats = Expect<Equal<Chats['openChatData'], Chat | null>>;

// Live and fetched messages share one type, so the open chat's messages are either.
export type MessagesAreChatMessages = Expect<Equal<Chats['messages'], ChatMessage[] | undefined>>;

// Joining or calling an admin hands back a chat that showChat adds.
export type ShowChatTakesAJoinedChat = Expect<
    Equal<Parameters<Chats['showChat']>[0], ApiResponse<'/brackets/{event_id}/matches/{match_id}/chat/join', 'post'>>
>;

// Outside a ChatProvider, send resolves to null.
export type SendGivesTheSentMessage = Expect<Equal<ReturnType<Chats['send']>, Promise<ChatMessage | null>>>;

export type OpenIdIsAChatId = Expect<Equal<Chats['openId'], Chat['id'] | null>>;

export type ReadersAlwaysGetChats = Expect<Equal<ReturnType<typeof useChats>, Chats>>;

// @ts-expect-error A chat id is a string, so opening chat 3 is a type error.
export const openChatThree = (chats: Chats) => chats.openChat(3);
