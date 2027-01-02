// Shared LittleWeiWei Firebase Authentication helper
(() => {
  const FIREBASE_CONFIG = {
    apiKey: 'AIzaSyDjdQI4tu4ON-V9bf7TjJd9eqc5yt6ynJc',
    authDomain: 'auth.littleweiwei.com',
    projectId: 'littleweiwei-618',
    appId: '1:328902759728:web:9d1b8600858260d38724f5'
  };

  let authInstance = null;
  let redirectChecked = false;

  function getAuth() {
    if (authInstance) return authInstance;
    if (typeof window.firebase !== 'undefined' && typeof window.firebase.auth === 'function') {
      if (!window.firebase.apps || !window.firebase.apps.length) {
        window.firebase.initializeApp(FIREBASE_CONFIG);
      }
      authInstance = window.firebase.auth();
    }
    return authInstance;
  }

  function formatUser(fbUser) {
    if (!fbUser) return null;
    return {
      id: fbUser.uid,
      email: fbUser.email || '',
      user_metadata: {
        display_name: fbUser.displayName || '',
        avatar_url: fbUser.photoURL || ''
      }
    };
  }

  function waitForAuthUser(auth) {
    return new Promise((resolve) => {
      const unsub = auth.onAuthStateChanged(
        (user) => {
          unsub();
          resolve(user || null);
        },
        () => resolve(null)
      );
    });
  }

  async function getUser() {
    const auth = getAuth();
    if (!auth) {
      try {
        const local = localStorage.getItem('lww-user');
        return local ? { email: local } : null;
      } catch {
        return null;
      }
    }
    if (!redirectChecked) {
      redirectChecked = true;
      try {
        await auth.getRedirectResult();
      } catch {}
    }
    const fbUser = await waitForAuthUser(auth);
    const user = formatUser(fbUser);
    try {
      if (user && user.email) localStorage.setItem('lww-user', user.email);
      else localStorage.removeItem('lww-user');
    } catch {}
    return user;
  }

  async function signInWithGoogle() {
    const auth = getAuth();
    if (!auth) return { error: { message: 'Firebase Auth SDK not loaded.' } };
    const provider = new window.firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      const res = await auth.signInWithPopup(provider);
      if (res && res.user && res.user.email) {
        try { localStorage.setItem('lww-user', res.user.email); } catch {}
      }
      window.location.reload();
      return { error: null };
    } catch (err) {
      if (err && err.code === 'auth/popup-blocked') {
        try {
          await auth.signInWithRedirect(provider);
          return { error: null };
        } catch (redirectErr) {
          return { error: { message: (redirectErr && redirectErr.message) || 'Google sign-in failed.' } };
        }
      }
      if (err && (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request')) {
        return { error: null };
      }
      return { error: { message: (err && err.message) || 'Google sign-in failed.' } };
    }
  }

  async function signInEmail(email, password) {
    const auth = getAuth();
    if (!auth) return { error: { message: 'Firebase Auth SDK not loaded.' } };
    try {
      const cred = await auth.signInWithEmailAndPassword(email, password);
      const user = formatUser(cred.user);
      if (user && user.email) {
        try { localStorage.setItem('lww-user', user.email); } catch {}
      }
      return { data: { user, session: cred.user }, error: null };
    } catch (err) {
      return { data: null, error: { message: (err && err.message) || 'Sign in failed.' } };
    }
  }

  async function signUpEmail(email, password) {
    const auth = getAuth();
    if (!auth) return { error: { message: 'Firebase Auth SDK not loaded.' } };
    try {
      const cred = await auth.createUserWithEmailAndPassword(email, password);
      if (cred && cred.user) {
        try {
          await cred.user.sendEmailVerification({ url: window.location.origin + '/' });
        } catch {
          try { await cred.user.sendEmailVerification(); } catch {}
        }
        await auth.signOut();
      }
      return { data: { user: formatUser(cred.user), session: null }, error: null };
    } catch (err) {
      return { data: null, error: { message: (err && err.message) || 'Sign up failed.' } };
    }
  }

  async function signOut() {
    const auth = getAuth();
    try {
      localStorage.removeItem('lww-user');
      sessionStorage.removeItem('lww-skip-login');
    } catch {}
    if (auth) await auth.signOut();
  }

  async function resetPassword(email) {
    const auth = getAuth();
    if (!auth) return { error: { message: 'Firebase Auth SDK not loaded.' } };
    try {
      await auth.sendPasswordResetEmail(email);
      return { error: null };
    } catch (err) {
      return { error: { message: (err && err.message) || 'Password reset failed.' } };
    }
  }

  async function updateProfile(meta) {
    const auth = getAuth();
    try { localStorage.setItem('lww-profile', JSON.stringify(meta)); } catch {}
    if (!auth || !auth.currentUser) return { data: null, error: null };
    try {
      const profileUpdate = { displayName: (meta && meta.display_name) || '' };
      if (meta && typeof meta.avatar_url === 'string' && meta.avatar_url.length <= 1800) {
        profileUpdate.photoURL = meta.avatar_url;
      }
      await auth.currentUser.updateProfile(profileUpdate);
      return { data: formatUser(auth.currentUser), error: null };
    } catch (err) {
      return { data: null, error: { message: (err && err.message) || 'Profile update failed.' } };
    }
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
    return !!getAuth();
  }

  window.LWWAuth = { getUser, getProfile, signInWithGoogle, signInEmail, signUpEmail, signOut, resetPassword, updateProfile, isConfigured };
})();
