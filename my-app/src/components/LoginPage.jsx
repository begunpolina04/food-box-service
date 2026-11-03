import { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true); // Переключатель: Вход или Регистрация
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const { login, register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Если это вход - вызываем login, если регистрация - register
    const success = isLogin
      ? await login(email, password)
      : await register(email, password);

    if (!success) {
      setError(
        isLogin
          ? "Неверный email или пароль"
          : "Ошибка регистрации (возможно, email занят)",
      );
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>{isLogin ? "Вход в систему" : "Регистрация"}</h2>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="plan-input"
            required
          />
          <input
            type="password"
            placeholder="Пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="plan-input"
            required
          />
          <button
            type="submit"
            className="btn btn-add"
            style={{ width: "100%" }}
          >
            {isLogin ? "Войти" : "Зарегистрироваться"}
          </button>
        </form>

        <p
          style={{
            textAlign: "center",
            marginTop: "20px",
            cursor: "pointer",
            color: "#FF7F50",
          }}
          onClick={() => {
            setIsLogin(!isLogin);
            setError("");
          }}
        >
          {isLogin
            ? "Нет аккаунта? Зарегистрироваться"
            : "Уже есть аккаунт? Войти"}
        </p>
      </div>
    </div>
  );
}
