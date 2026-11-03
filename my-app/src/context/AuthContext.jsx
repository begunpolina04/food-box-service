import { createContext, useState, useContext } from "react";
import { loginUser, registerUser } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("auth_user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  // Вход через сервер
  const login = async (email, password) => {
    try {
      const response = await loginUser({ email, password });
      const { token } = response.data;

      // Расшифровываем payload токена, чтобы достать роль (admin/user)
      const payload = JSON.parse(atob(token.split(".")[1]));
      const userData = {
        email: payload.email,
        role: payload.role,
        name: payload.email.split("@")[0],
      };

      // Сохраняем токен для axios (в api.js мы его подставляем)
      localStorage.setItem("token", token);
      localStorage.setItem("auth_user", JSON.stringify(userData));
      setUser(userData);
      return true;
    } catch (error) {
      console.error(error);
      return false;
    }
  };

  // Регистрация через сервер
  const register = async (email, password) => {
    try {
      await registerUser({ email, password });
      // После успешной регистрации сразу логиним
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
