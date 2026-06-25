import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import supabase from '../lib/supabase';

const AuthContext = createContext({ user: null, profile: null, loading: true, refreshProfile: () => {}, setProfile: () => {} });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const userRef = useRef(null);
  const initRef = useRef(false);

  const fetchProfile = useCallback(async (userId, token) => {
    if (!userId) return null;
    try {
      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch(`/api/profiles?user_id=${userId}`, { headers });
      if (!res.ok) {
        console.error('Profile fetch HTTP error:', res.status);
        return null;
      }
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setProfile(data[0]);
        // Update presence in background
        try {
          await fetch('/api/presence', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...headers },
          });
        } catch {}
        return data[0];
      } else {
        // Create profile
        const createRes = await fetch('/api/profiles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify({}),
        });
        if (!createRes.ok) {
          console.error('Profile create HTTP error:', createRes.status);
          return null;
        }
        const created = await createRes.json();
        if (created && !created.error) {
          setProfile(created);
          return created;
        }
        return null;
      }
    } catch (err) {
      console.error('Profile fetch error:', err);
      return null;
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (userRef.current) {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        await fetchProfile(userRef.current.id, session?.access_token);
      } catch (err) {
        console.error('Refresh profile error:', err);
      }
    }
  }, [fetchProfile]);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!mounted) return;
      if (session?.user) {
        userRef.current = session.user;
        setUser(session.user);
        await fetchProfile(session.user.id, session.access_token);
      }
      if (mounted) setLoading(false);
    }).catch(err => {
      console.error('getSession error:', err);
      if (mounted) setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      if (session?.user) {
        userRef.current = session.user;
        setUser(session.user);
        await fetchProfile(session.user.id, session.access_token);
      } else {
        userRef.current = null;
        setUser(null);
        setProfile(null);
      }
      if (mounted) setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  return (
    <AuthContext.Provider value={{ user, profile, loading, refreshProfile, setProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
