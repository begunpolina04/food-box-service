import { createContext, useState, useContext, useEffect } from "react";
import { loginUser } from "../api";

const AuthContext = createContext(null);

function currentSession() {
  try {
    const encoded = localStorage.getItem("token").split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
    const { email, role, exp } = JSON.parse(new TextDecoder().decode(bytes));
    return exp * 1000 > Date.now() ? { email, role, name: email.split("@")[0] } : null;
  } catch {
    return null;
  }
}

function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("auth_user");
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(currentSession);

  const login = async (email, password) => {
    const { data } = await loginUser({ email, password });
    localStorage.setItem("token", data.token);
    setUser(currentSession());
  };

  const logout = () => {
    clearSession();
    setUser(null);
  };

  useEffect(() => {
    if (!currentSession()) clearSession();
    window.addEventListener("foodbox-session-expired", logout);
    return () => window.removeEventListener("foodbox-session-expired", logout);
  }, []);

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
