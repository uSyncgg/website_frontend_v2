import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from 'services/supabaseClient';

export function useAuth() {
    const [session, setSession] = useState<Session | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        void supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            setLoading(false);
        });

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => setSession(session));

        return () => subscription.unsubscribe();
    }, []);

    const profileComplete = session?.user?.app_metadata?.profile_complete === true;

    return {
        session,
        user: session?.user ?? null,
        isLoggedIn: !!session,
        profileComplete,
        loading,
    };
}
