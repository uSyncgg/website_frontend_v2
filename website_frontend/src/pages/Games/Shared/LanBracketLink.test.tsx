import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import apiClient from 'services/apiClient';
import { settle } from 'test/settle';
import { LanBracketLink } from './LanBracketLink';

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn() } }));

const get = apiClient.get as jest.Mock;

// GET /events/lans/:path/bracket answers with this, or rejects.
const lanBracketIs = (answer: () => Promise<unknown>) =>
    get.mockImplementation((path: string) =>
        path === '/events/lans/basai-crown-series/bracket'
            ? answer().then((data) => ({ data }))
            : Promise.reject(new Error(`Unexpected GET ${path}`)),
    );

const renderLink = () =>
    render(
        <MemoryRouter>
            <LanBracketLink path="basai-crown-series" />
        </MemoryRouter>,
    );

describe('LanBracketLink', () => {
    it.each(['published', 'complete'])('links to a %s bracket', async (status) => {
        lanBracketIs(() => Promise.resolve({ public_id: 'evt-basai', status }));
        renderLink();

        expect(await screen.findByRole('link', { name: 'View bracket' })).toHaveAttribute(
            'href',
            '/brackets/evt-basai',
        );
    });

    it("shows nothing while the LAN's bracket isn't published", async () => {
        lanBracketIs(() => Promise.resolve(null));
        renderLink();
        await settle();

        expect(screen.queryByRole('link', { name: 'View bracket' })).toBeNull();
    });

    it("shows nothing if the bracket can't be loaded", async () => {
        lanBracketIs(() => Promise.reject(new Error('Network Error')));
        renderLink();
        await settle();

        expect(screen.queryByRole('link', { name: 'View bracket' })).toBeNull();
    });
});

describe('LanBracketLink when the lookup fails', () => {
    it('says the bracket link could not be loaded', async () => {
        lanBracketIs(() => Promise.reject(new Error('Network Error')));
        renderLink();

        expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't check for this LAN's bracket.");
    });

    it('shows no error once the lookup succeeds', async () => {
        lanBracketIs(() => Promise.resolve(null));
        renderLink();
        await settle();

        expect(screen.queryByRole('alert')).toBeNull();
    });
});
