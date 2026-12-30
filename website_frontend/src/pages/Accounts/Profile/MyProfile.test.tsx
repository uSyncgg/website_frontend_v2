import { Route, Routes } from 'react-router';
import { CurrentUserProvider } from 'hooks';
import { renderPages } from 'test/renderPages';
import { settle } from 'test/settle';
import { MyProfile } from './Profile';

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

it("goes on to the host's own profile, at the part of it that was linked to", async () => {
    const view = renderPages(
        <CurrentUserProvider>
            <Routes>
                <Route path="/profile" element={<MyProfile />} />
                <Route path="/profile/:publicId/:username" element={<p>Profile page</p>} />
            </Routes>
        </CurrentUserProvider>,
        ['/profile#wallet'],
    );
    await settle();
    await settle();
    expect(view.address()).toBe('/profile/hostpub/HostCo');
    expect(view.hash()).toBe('#wallet');
});
