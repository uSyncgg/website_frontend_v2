import type { ReactNode } from 'react';
import { act, render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Renders pages in the kind of router the site has (index.js), which the leave guard needs.
// MemoryRouter can't stop a navigation.

// jsdom has no Request, and the router makes one for every navigation. Nothing here reads it.
class FakeRequest {
    readonly url: string;
    readonly signal: AbortSignal | undefined;
    constructor(url: string, options: { signal?: AbortSignal } = {}) {
        this.url = url;
        this.signal = options.signal;
    }
}
if (!('Request' in global)) Object.assign(global, { Request: FakeRequest });

/** `history` is the addresses visited so far, the last one open. `pages` holds the Routes. */
export const renderPages = (pages: ReactNode, history: string[]) => {
    const router = createMemoryRouter([{ path: '*', element: pages }], { initialEntries: history });
    const { unmount } = render(<RouterProvider router={router} />);
    return {
        unmount,
        address: () => `${router.state.location.pathname}${router.state.location.search}`,
        hash: () => router.state.location.hash,
        goTo: (address: string) => act(() => router.navigate(address)),
        goBack: () => act(() => router.navigate(-1)),
    };
};
