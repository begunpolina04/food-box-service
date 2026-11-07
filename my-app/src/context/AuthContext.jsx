import { createContext, useState, useContext } from "react";
import { loginUser, registerUser } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("auth_user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const login = async (email, password) => {
    try {
      const response = await loginUser({ email, password });
      const { token } = response.data;

      const payload = JSON.parse(atob(token.split(".")[1]));
      const userData = {
        email: payload.email,
        role: payload.role,
        name: payload.email.split("@")[0],
      };

      localStorage.setItem("token", token);
      localStorage.setItem("auth_user", JSON.stringify(userData));
      setUser(userData);
      return true;
    } catch (error) {
      console.error(error);
      return false;
    }
  };

  const register = async (email, password) => {
    try {
      await registerUser({ email, password });
      return await login(email, password);
    } catch (error) {
      console.error(error);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("auth_user");
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
