import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { getSupabaseClient, supabaseUrl } from '../utils/supabase';

const supabase = getSupabaseClient();

const AuthCtx = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthCtx);

function resolveFirmOwnerId(sessionUser) {
  if (!sessionUser) return null;
  const meta = sessionUser.user_metadata || {};
  return meta.firm_owner_id || sessionUser.id;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(!!supabase);
  const initialized = useRef(false);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    if (initialized.current) return;
    initialized.current = true;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setUser(newSession?.user ?? null);
    });

    return () => listener?.subscription?.unsubscribe();
  }, []);

  const login = useCallback(async (email, password) => {
    if (!supabase) {
      return { success: false, message: 'Supabase not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local' };
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      if (error.message?.includes('Invalid login')) {
        return { success: false, message: 'Invalid email or password.' };
      }
      return { success: false, message: error.message };
    }

    setUser(data.user);
    setSession(data.session);
    return { success: true, user: data.user };
  }, []);

  const register = useCallback(async ({ email, password, firmName, contactName }) => {
    if (!supabase) {
      return { success: false, message: 'Supabase not configured.' };
    }

    const res = await fetch(`${supabaseUrl}/functions/v1/auth-register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, firm_name: firmName, contact_name: contactName }),
    });

    const result = await res.json();

    if (!result.success) {
      return { success: false, message: result.error || 'Registration failed.' };
    }

    return login(email, password);
  }, [login]);

  const logout = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setSession(null);
  }, []);

  const getAccessToken = useCallback(async () => {
    if (!session?.access_token) return null;
    return session.access_token;
  }, [session]);

  const firmOwnerId = resolveFirmOwnerId(user);

  return (
    <AuthCtx.Provider value={{
      user,
      session,
      loading,
      login,
      register,
      logout,
      getAccessToken,
      firmOwnerId,
      isAuthenticated: !!user,
      role: user?.user_metadata?.role || 'staff',
      firmName: user?.user_metadata?.firm_name || '',
    }}>
      {children}
    </AuthCtx.Provider>
  );
}