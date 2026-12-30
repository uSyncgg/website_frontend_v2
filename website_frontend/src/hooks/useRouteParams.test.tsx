import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { useRouteParams } from './useRouteParams';

const MATCH = '/brackets/:eventId/matches/:matchId';

const Match = () => {
    const { eventId, matchId } = useRouteParams(MATCH);
    return <p>{`${matchId} in ${eventId}`}</p>;
};

const openMatchPage = (address: string, route: string) =>
    render(
        <MemoryRouter initialEntries={[address]}>
            <Routes>
                <Route path={route} element={<Match />} />
            </Routes>
        </MemoryRouter>,
    );

it("gives the params in the page's address", () => {
    openMatchPage('/brackets/evt%2F1/matches/W1M2', MATCH);
    expect(screen.getByText('W1M2 in evt/1')).toBeInTheDocument();
});

it("throws on a page whose route doesn't have one of them", () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => openMatchPage('/brackets/evt-1', '/brackets/:eventId')).toThrow(
        'The route /brackets/:eventId/matches/:matchId has no "matchId" in this address.',
    );
});
