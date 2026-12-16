import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { pageSeo } from 'test/pageSeo';
import { ComingSoon } from './ComingSoon';

it('gives search engines its real URL', () => {
    render(
        <MemoryRouter>
            <ComingSoon />
        </MemoryRouter>,
    );

    expect(pageSeo().canonicalUrl).toBe('https://www.usync.gg/Comingsoon');
});
