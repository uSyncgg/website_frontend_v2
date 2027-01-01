import { fireEvent, screen } from '@testing-library/react';
import { click, type } from './eventFormPage';
import { havePlaces } from './fakeEventApi';
import type { FoundPlace } from './fakeEventApi';
import { settleAll } from './settle';

// Places an address search finds, and picking one of them.

export const sanFrancisco: FoundPlace = {
    reference: 'san-francisco',
    address: '1, Example Plaza, San Francisco, California, 94103, United States',
    city: 'San Francisco',
    state: 'CA',
    exact: true,
    timezone: 'America/Los_Angeles',
};
export const evanston: FoundPlace = {
    ...sanFrancisco,
    reference: 'evanston',
    address: '2, Example Plaza, Evanston, Illinois, 60201, United States',
    city: 'Evanston',
    state: 'IL',
    timezone: 'America/Chicago',
};

export const find = async (typed: string) => {
    type('Address', typed);
    await click('button', 'Find');
};
export const pickMatch = async (place: FoundPlace) => {
    fireEvent.click(screen.getByRole('button', { name: place.address }));
    await settleAll();
};
/** Searches for "Example Plaza", which finds both places, and picks one. */
export const move = async (place: FoundPlace) => {
    havePlaces(sanFrancisco, evanston);
    await find('Example Plaza');
    await pickMatch(place);
};
