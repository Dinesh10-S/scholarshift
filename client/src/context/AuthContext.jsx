import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';

import {
  fetchCurrentUser,
  loginUser,
  registerUser,
  saveStudentProfile
} from '../services/api.js';

const AuthContext = createContext(null);

const TOKEN_KEY = 'scholarshift-token';
const PROFILE_KEY = 'scholarshift-profile';

function cacheProfile(user) {
  if (user?.profile) {
    localStorage.setItem(
      PROFILE_KEY,
      JSON.stringify(user.profile)
    );
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) {
      setLoading(false);
      return;
    }

    fetchCurrentUser()
      .then(currentUser => {
        setUser(currentUser);
        cacheProfile(currentUser);
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
      })
      .finally(() => setLoading(false));

  }, []);

  async function signIn(email, password) {
    const data = await loginUser({ email, password });

    localStorage.setItem(TOKEN_KEY, data.token);

    setUser(data.user);
    cacheProfile(data.user);

    return data.user;
  }

  async function signUp(name, email, password) {
    const data = await registerUser({
      name,
      email,
      password
    });

    localStorage.setItem(TOKEN_KEY, data.token);

    setUser(data.user);
    cacheProfile(data.user);

    return data.user;
  }

  async function updateProfile(profile) {
    const updatedUser = await saveStudentProfile(profile);

    setUser(updatedUser);
    cacheProfile(updatedUser);

    return updatedUser;
  }

  function signOut() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(PROFILE_KEY);
    setUser(null);
  }

  const value = useMemo(() => ({
    user,
    loading,
    isAuthenticated: Boolean(user),
    signIn,
    signUp,
    signOut,
    updateProfile
  }), [user, loading]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider.'
    );
  }

  return context;
}