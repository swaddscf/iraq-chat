import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import supabase from '../lib/supabase';

const AuthContext = createContext({ user: null, profile: null, loading: true, refreshProfile: () => {}, setProfile: () => {} });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const userRef = useRef(null);
  const initRef = useRef(false);
  const retryCountRef = useRef(0);
  const MAX_RETRIES = 3;

  const fetchProfile = useCallback(async (userId, token) => {
    if (!userId) return null;
    try {
      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch(`/api/profiles?user_id=${userId}`, { 
        headers,
        signal: AbortSignal.timeout(5000) // 5 second timeout
      });
      if (!res.ok) {
        console.error('Profile fetch HTTP error:', res.status);
        if (res.status === 401) {
          setError('جلسة غير صحيحة. يرجى تسجيل الدخول مجدداً');
        }
        return null;
      }
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setProfile(data[0]);
        setError(null);
        // Update presence in background
        try {
          await fetch('/api/presence', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...headers },
          });
        } catch (e) {
          console.warn('Presence update failed:', e);
        }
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
          setError(null);
          return created;
        }
        return null;
      }
    } catch (err) {
      console.error('Profile fetch error:', err);
      if (err.name !== 'AbortError') {
        retryCountRef.current++;
        if (retryCountRef.current < MAX_RETRIES) {
          console.warn(`Retrying profile fetch... (${retryCountRef.current}/${MAX_RETRIES})`);
          await new Promise(resolve => setTimeout(resolve, 1000 * retryCountRef.current));
          return fetchProfile(userId, token);
        }
        setError('فشل تحميل الملف الشخصي');
      }
      return null;
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (userRef.current) {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        retryCountRef.current = 0;
        await fetchProfile(userRef.current.id, session?.access_token);
      } catch (err) {
        console.error('Refresh profile error:', err);
        setError('فشل تحديث الملف الشخصي');
      }
    }
  }, [fetchProfile]);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    let mounted = true;

    const initAuth = async () => {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (!mounted) return;
        if (session?.user) {
          userRef.current = session.user;
          setUser(session.user);
          retryCountRef.current = 0;
          await fetchProfile(session.user.id, session.access_token);
        }
        if (mounted) setLoading(false);
      } catch (err) {
        console.error('getSession error:', err);
        setError('فشل الاتصال بالخادم');
        if (mounted) setLoading(false);
      }
    };

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      if (session?.user) {
        userRef.current = session.user;
        setUser(session.user);
        retryCountRef.current = 0;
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
      subscription?.unsubscribe();
    };
  }, [fetchProfile]);

  return (
    <AuthContext.Provider value={{ user, profile, loading, error, refreshProfile, setProfile, setError }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
