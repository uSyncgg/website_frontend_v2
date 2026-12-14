import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useAuth, useCurrentUser } from 'hooks';
import { getChats, getMessages, markRead, sendMessage, subscribeToChat } from 'services/chats';
import { onNotification } from 'services/notifications';
import type { ApiResponse } from 'types/api';
import type { ChatMessage } from 'types/realtime';

// Every open chat of the signed-in account, for the whole site: the navbar's chat button lists
// them, and the chat window (one at a time, floating bottom-right) stays open as you move
// between pages.
//
// - The list loads on sign-in, when you come back to the tab, and when a notification arrives
//   (a new match means a new chat). Nothing polls.
// - Each open chat has one Realtime subscription here, so new messages light up the list even
//   when the chat isn't open. Messages are only kept for chats you've opened; on (re)connecting
//   anything missed is fetched with ?after=.
// - A chat that closes drops out of the list and its window closes, for good.

type Chat = ApiResponse<'/chats', 'get'>[number];
type ChatId = Chat['id'];

export type Chats = {
    signedIn: boolean;
    chats: Chat[];
    unreadCount: number;
    openId: ChatId | null;
    openChatData: Chat | null;
    messages: ChatMessage[] | undefined;
    closedNotice: string | null;
    dismissClosedNotice: () => void;
    openChat: (chatId: ChatId) => void;
    showChat: (chat: Chat) => void;
    closeWindow: () => void;
    send: (chatId: ChatId, body: string) => Promise<ChatMessage | null>;
    refresh: () => Promise<void>;
    chatForMatch: (eventId: string, code: string) => Chat | null;
};

const ChatContext = createContext<Chats | null>(null);

const merge = (list: ChatMessage[], more: ChatMessage[]) => {
    const seen = new Set(list.map((m) => m.id));
    const added = more.filter((m) => !seen.has(m.id));
    return added.length ? [...list, ...added].sort((a, b) => a.id - b.id) : list;
};

export const ChatProvider = ({ children }: { children: ReactNode }) => {
    const { session } = useAuth();
    const { defaultProfile } = useCurrentUser();
    const signedIn = !!session && !!defaultProfile;
    const [chats, setChats] = useState<Chat[]>([]);
    const [openId, setOpenId] = useState<ChatId | null>(null);
    const [messages, setMessages] = useState<Record<ChatId, ChatMessage[]>>({}); // { chatId: [message] } for chats opened this visit
    const [closedNotice, setClosedNotice] = useState<string | null>(null);
    const openRef = useRef<ChatId | null>(null);
    const messagesRef = useRef<Record<ChatId, ChatMessage[]>>({});
    openRef.current = openId;
    messagesRef.current = messages;

    const refresh = useCallback(() => {
        if (!signedIn) return Promise.resolve();
        return getChats()
            .then((list: Chat[]) => {
                setChats(list);
                const ids = new Set(list.map((c) => c.id));
                if (openRef.current && !ids.has(openRef.current)) setOpenId(null);
            })
            .catch(() => {});
    }, [signedIn]);

    useEffect(() => {
        if (!signedIn) {
            setChats([]);
            setOpenId(null);
            setMessages({});
            return undefined;
        }
        void refresh();
        const onVisible = () => {
            if (document.visibilityState === 'visible') void refresh();
        };
        document.addEventListener('visibilitychange', onVisible);
        const stop = onNotification(() => refresh());
        return () => {
            document.removeEventListener('visibilitychange', onVisible);
            stop();
        };
    }, [signedIn, refresh]);

    const read = useCallback((chatId: ChatId, list: ChatMessage[]) => {
        const last = list[list.length - 1];
        if (!last) return;
        setChats((cs) => cs.map((c) => (c.id === chatId ? { ...c, hasUnread: false } : c)));
        markRead(chatId, last.id).catch(() => {});
    }, []);

    // Fetches what's new for a chat whose messages we hold (or its whole history the first time).
    const catchUp = useCallback(
        async (chatId: ChatId) => {
            const have = messagesRef.current[chatId];
            const after = have?.length ? have[have.length - 1].id : 0;
            try {
                const more: ChatMessage[] = await getMessages(chatId, after);
                const next = merge(messagesRef.current[chatId] ?? [], more);
                setMessages((m) => ({ ...m, [chatId]: merge(m[chatId] ?? [], more) }));
                if (openRef.current === chatId) read(chatId, next);
                // eslint-disable-next-line @typescript-eslint/no-explicit-any -- axios rejects with any; the status read narrows it
            } catch (err: any) {
                if (err.response?.status === 410 || err.response?.status === 403) void refresh();
            }
        },
        [read, refresh],
    );

    const removeChat = useCallback((chatId: ChatId) => {
        setChats((cs) => cs.filter((c) => c.id !== chatId));
        setMessages((m) => {
            const { [chatId]: _, ...rest } = m;
            return rest;
        });
        if (openRef.current === chatId) {
            setOpenId(null);
            setClosedNotice('That chat has closed.');
        }
    }, []);

    // One Realtime subscription per open chat.
    const idsKey = chats
        .map((c) => c.id)
        .sort()
        .join(',');
    useEffect(() => {
        if (!idsKey) return undefined;
        const stops = idsKey.split(',').map((chatId) =>
            subscribeToChat(chatId, {
                onMessage: (message: ChatMessage) => {
                    if (!message) return;
                    setChats((cs) =>
                        cs
                            .map((c) =>
                                c.id === chatId
                                    ? {
                                          ...c,
                                          lastMessageAt: message.createdAt,
                                          hasUnread: openRef.current === chatId ? c.hasUnread : true,
                                      }
                                    : c,
                            )
                            .sort((a, b) =>
                                (b.lastMessageAt || b.openedAt || '').localeCompare(
                                    a.lastMessageAt || a.openedAt || '',
                                ),
                            ),
                    );
                    if (messagesRef.current[chatId]) {
                        setMessages((m) => ({ ...m, [chatId]: merge(m[chatId] ?? [], [message]) }));
                    }
                    if (openRef.current === chatId) read(chatId, [message]);
                },
                onClosed: () => removeChat(chatId),
                onSubscribed: () => {
                    if (messagesRef.current[chatId]) void catchUp(chatId);
                },
            }),
        );
        return () => stops.forEach((stop) => stop());
    }, [idsKey, catchUp, read, removeChat]);

    const openChat = useCallback(
        (chatId: ChatId) => {
            setClosedNotice(null);
            setOpenId(chatId);
            void catchUp(chatId);
        },
        [catchUp],
    );

    // A chat the server just handed back (joining, calling an admin): add or update it, then open it.
    const showChat = useCallback(
        (chat: Chat) => {
            setChats((cs) =>
                cs.some((c) => c.id === chat.id) ? cs.map((c) => (c.id === chat.id ? chat : c)) : [chat, ...cs],
            );
            openChat(chat.id);
        },
        [openChat],
    );

    const send = useCallback(
        async (chatId: ChatId, body: string) => {
            try {
                const message: ChatMessage = await sendMessage(chatId, body);
                setMessages((m) => ({ ...m, [chatId]: merge(m[chatId] ?? [], [message]) }));
                setChats((cs) => cs.map((c) => (c.id === chatId ? { ...c, lastMessageAt: message.createdAt } : c)));
                return message;
                // eslint-disable-next-line @typescript-eslint/no-explicit-any -- axios rejects with any; the status read narrows it
            } catch (err: any) {
                if (err.response?.status === 410) removeChat(chatId);
                throw err;
            }
        },
        [removeChat],
    );

    const value = useMemo(
        (): Chats => ({
            signedIn,
            chats,
            unreadCount: chats.filter((c) => c.hasUnread).length,
            openId,
            openChatData: chats.find((c) => c.id === openId) ?? null,
            messages: openId ? messages[openId] : undefined,
            closedNotice,
            dismissClosedNotice: () => setClosedNotice(null),
            openChat,
            showChat,
            closeWindow: () => setOpenId(null),
            send,
            refresh,
            chatForMatch: (eventId: string, code: string) =>
                chats.find((c) => c.eventPublicId === eventId && c.matchCode === code) ?? null,
        }),
        [signedIn, chats, openId, messages, closedNotice, openChat, showChat, send, refresh],
    );

    return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};

// Outside a ChatProvider (tests, prerendering) chats are simply absent.
const NONE: Chats = {
    signedIn: false,
    chats: [],
    unreadCount: 0,
    openId: null,
    openChatData: null,
    messages: undefined,
    closedNotice: null,
    dismissClosedNotice: () => {},
    openChat: () => {},
    showChat: () => {},
    closeWindow: () => {},
    send: async () => null,
    refresh: async () => {},
    chatForMatch: () => null,
};

export const useChats = (): Chats => useContext(ChatContext) ?? NONE;
