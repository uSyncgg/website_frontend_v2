import { act } from '@testing-library/react';

// Stands in for services/supabaseClient, whose login server isn't there in tests.
// Use with jest.mock('services/supabaseClient', () => require('test/fakeLogin')).

type FakeSession = { access_token: string; user: { id: string } };
type AuthListener = (event: string, session: FakeSession | null) => void;

const session = (token: string): FakeSession => ({ access_token: token, user: { id: 'user-1' } });

let listeners: AuthListener[] = [];
let isSignedIn = true;
beforeEach(() => {
    isSignedIn = true;
    listeners = [];
});

// Live updates never come.
const quietChannel = { on: () => quietChannel, subscribe: () => quietChannel };

export const supabase = {
    channel: () => quietChannel,
    removeChannel: () => Promise.resolve('ok'),
    auth: {
        getSession: () => Promise.resolve({ data: { session: isSignedIn ? session('token-1') : null } }),
        onAuthStateChange: (listener: AuthListener) => {
            listeners.push(listener);
            const unsubscribe = () => {
                listeners = listeners.filter((other) => other !== listener);
            };
            return { data: { subscription: { unsubscribe } } };
        },
    },
};

/** Before the page is opened. Everyone is signed in otherwise. */
export const beSignedOut = () => {
    isSignedIn = false;
};

/** What Supabase does in the background about once an hour. */
export const refreshLoginToken = () =>
    act(async () => listeners.forEach((listener) => listener('TOKEN_REFRESHED', session('token-2'))));
