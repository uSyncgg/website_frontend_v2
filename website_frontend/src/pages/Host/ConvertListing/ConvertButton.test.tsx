import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { ownListing } from 'test/ownListings';
import type { OwnListing } from 'test/ownListings';
import { ListedEventCard } from '../ListedEvents';

const REASON = "LANs with passes on uSync can't be converted to hosted yet.";

const showCard = (fields: Partial<OwnListing>) =>
    render(
        <MemoryRouter>
            <ul>
                <ListedEventCard event={ownListing(fields)} onAct={() => {}} />
            </ul>
        </MemoryRouter>,
    );
const button = () => screen.queryByRole('link', { name: 'Convert Island LAN to Hosted' });

it('leads to the form when the API allows converting', () => {
    showCard({ id: 'lan-1', canConvert: true });
    expect(button()).toHaveAttribute('href', '/host/listed/lan-1/convert');
});

it("shows the API's reason instead when there is one", () => {
    showCard({ cantConvertReason: REASON });
    expect(button()).toBeNull();
    expect(screen.getByText(REASON)).toBeInTheDocument();
});

it('is hidden for any other event', () => {
    showCard({});
    expect(button()).toBeNull();
    expect(screen.queryByText(/convert/i)).toBeNull();
});
