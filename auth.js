// Shared LittleWeiWei Supabase Authentication helper
// Paste your Supabase Project URL and Anon (publishable) Key from:
// Supabase Dashboard -> Project Settings -> API
(() => {
  const SUPABASE_URL = 'https://knpeskfczecvpxwtzumc.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_N4M9g37hoML9J21waxsLoA_Gz8UfhDZ';

  let client = null;
  function getClient() {
    if (client) return client;
    if (
      typeof window.supabase !== 'undefined' &&
      SUPABASE_URL.startsWith('https://') &&
      !SUPABASE_ANON_KEY.startsWith('YOUR_')
    ) {
      client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }
    return client;
  }

  async function getUser() {
    const sb = getClient();
    if (!sb) {
      try {
        const local = localStorage.getItem('lww-user');
        return local ? { email: local } : null;
      } catch {
        return null;
      }
    }
    const { data } = await sb.auth.getSession();
    const user = data && data.session ? data.session.user : null;
    try {
      if (user && user.email) localStorage.setItem('lww-user', user.email);
      else localStorage.removeItem('lww-user');
    } catch {}
    return user;
  }

  async function signInWithGoogle() {
    const sb = getClient();
    if (!sb) return { error: { message: 'Add your Supabase URL & Anon Key in auth.js first.' } };
    return sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + window.location.pathname }
    });
  }

  async function signInEmail(email, password) {
    const sb = getClient();
    if (!sb) return { error: { message: 'Add your Supabase URL & Anon Key in auth.js first.' } };
    const res = await sb.auth.signInWithPassword({ email, password });
    if (!res.error && res.data && res.data.user) {
      try { localStorage.setItem('lww-user', res.data.user.email || email); } catch {}
    }
    return res;
  }

  async function signUpEmail(email, password) {
    const sb = getClient();
    if (!sb) return { error: { message: 'Add your Supabase URL & Anon Key in auth.js first.' } };
    const res = await sb.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin + '/' }
    });
    if (!res.error && res.data && res.data.session && res.data.user) {
      try { localStorage.setItem('lww-user', res.data.user.email || email); } catch {}
    }
    return res;
  }

  async function signOut() {
    const sb = getClient();
    try {
      localStorage.removeItem('lww-user');
      sessionStorage.removeItem('lww-skip-login');
    } catch {}
    if (sb) await sb.auth.signOut();
  }

  async function resetPassword(email) {
    const sb = getClient();
    if (!sb) return { error: { message: 'Supabase not configured.' } };
    return sb.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/'
    });
  }

  async function updateProfile(meta) {
    const sb = getClient();
    try { localStorage.setItem('lww-profile', JSON.stringify(meta)); } catch {}
    if (!sb) return { data: null, error: null };
    return sb.auth.updateUser({ data: meta });
  }

  function getProfile(userObj) {
    let localProf = {};
    try { localProf = JSON.parse(localStorage.getItem('lww-profile') || '{}'); } catch {}
    const meta = (userObj && userObj.user_metadata) || {};
    const email = (userObj && userObj.email) || '';
    const name = localProf.display_name || meta.display_name || (email ? email.split('@')[0] : '');
    const avatar = localProf.avatar_url || meta.avatar_url || '';
    return { name, avatar, email };
  }

  function isConfigured() {
    return !!getClient();
  }

  window.LWWAuth = { getUser, getProfile, signInWithGoogle, signInEmail, signUpEmail, signOut, resetPassword, updateProfile, isConfigured };
})();
