import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useCurrentUser } from 'hooks';
import { showHostingOffNotice } from 'hooks/usePostYourEvent';
import { canHostBrackets, profileUrl } from 'utils/profiles';

// Creating events: only while viewing as a host or venue profile with bracket hosting on (the
// view picked in the navbar's "Viewing as" menu). Switching to another view sends you back to
// that profile, and a host with bracket hosting off is told how to turn it on. The API checks the
// same rule when an event is created. Managing an existing event isn't gated here - see the
// /host/events/:eventId routes in index.js.
// Logged out -> /login. Sign-up unfinished -> /complete-profile.
export function RequireBracketHost() {
    const { status, defaultProfile } = useCurrentUser();
    const location = useLocation();

    const hostingOff = defaultProfile?.type === 'host' && !canHostBrackets(defaultProfile);
    useEffect(() => {
        if (hostingOff) showHostingOffNotice();
    }, [hostingOff]);

    if (status === 'loading') return null;

    if (status === 'anonymous') {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }
    if (status === 'incomplete') {
        return <Navigate to="/complete-profile" replace />;
    }
    if (!canHostBrackets(defaultProfile)) {
        return <Navigate to={defaultProfile ? profileUrl(defaultProfile) : '/settings/profile'} replace />;
    }
    return <Outlet />;
}
