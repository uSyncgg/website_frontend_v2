import { screen, within } from '@testing-library/react';

// The Details card on the staff overview and the public page (both use EventDetailsCard).
export const findDetailsCard = () => screen.findByRole('region', { name: 'Details' });

export const findDetailTerms = async () =>
    within(await findDetailsCard())
        .getAllByRole('term')
        .map((term) => term.textContent);
