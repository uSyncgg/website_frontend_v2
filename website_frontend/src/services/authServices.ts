import { supabase } from './supabaseClient';
import type { Provider } from '@supabase/supabase-js';
import type { Path } from 'react-router';

// Where a login/sign-up lands when the user didn't come from somewhere specific.
// /complete-profile forwards users who already have a profile on to it.
export const DEFAULT_AUTH_PATH = '/complete-profile';

// `returnTo` is a same-site path (see getReturnPath) to land on after the email link or provider round trip.
export function signUp(email: string, password: string, returnTo: string = DEFAULT_AUTH_PATH) {
    return supabase.auth.signUp({
        email,
        password,
        options: {
            emailRedirectTo: `${window.location.origin}${returnTo}`,
        },
    });
}

export function signInWithPassword(email: string, password: string) {
    return supabase.auth.signInWithPassword({ email, password });
}

// Supabase only emails addresses that belong to a user, but reports success either way.
export function sendPasswordReset(email: string) {
    return supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
    });
}

// The reset link signs the user in with a recovery session, which is what authorizes this.
export function updatePassword(password: string) {
    return supabase.auth.updateUser({ password });
}

export function signInWithProvider(provider: Provider, returnTo: string = DEFAULT_AUTH_PATH) {
    return supabase.auth.signInWithOAuth({
        provider,
        options: {
            redirectTo: `${window.location.origin}${returnTo}`,
        },
    });
}

// Turns the `from` location that links pass to /login and /signup into a path to return to,
// or null. Only same-site paths are allowed, so the link can't send users to another site.
// The hash is dropped because the provider redirect puts the session in it.
export function getReturnPath(from: Partial<Path> | null | undefined) {
    const path = from?.pathname ? `${from.pathname}${from.search ?? ''}` : null;
    return isSameSitePath(path) ? path : null;
}

// True for a path on this site. Browsers treat "//evil.com" and "/\evil.com" as links to another
// site, so both are rejected.
export function isSameSitePath(path: unknown): path is string {
    return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/\\');
}
