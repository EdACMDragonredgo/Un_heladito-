import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { loginRequest, logoutRequest, refreshSession, registerRequest } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    refreshSession().then((session) => { if (active) setUser(session); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const login = async (email, password) => {
    try { const session = await loginRequest(email, password); setUser(session); return { ok: true, user: session }; }
    catch (error) { return { ok: false, message: error.message || 'Correo o contraseña incorrectos.' }; }
  };

  const register = async (payload) => {
    try { const session = await registerRequest(payload); setUser(session); return { ok: true, user: session }; }
    catch (error) { return { ok: false, message: error.message || 'No fue posible crear la cuenta.' }; }
  };

  const logout = async () => { await logoutRequest(); setUser(null); };
  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider.');
  return context;
}
