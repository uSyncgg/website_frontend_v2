import { createClient } from '@supabase/supabase-js';
import { environment } from 'config/environment';

export const supabase = createClient(
    environment.REACT_APP_SUPABASE_URL,
    environment.REACT_APP_SUPABASE_PUBLISHABLE_KEY,
);
