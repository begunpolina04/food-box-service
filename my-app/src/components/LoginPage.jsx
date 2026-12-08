import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { requestRegistration, confirmRegistration, requestPasswordReset, resetPassword } from '../api';

const headings = { login: 'Вход в FoodBox', register: 'Создать аккаунт', reset: 'Восстановить пароль' };

export default function LoginPage() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [codeStep, setCodeStep] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const { login } = useAuth();

  function switchMode(next, message = '') {
    setMode(next);
    setNotice(message);
    setError('');
    setCodeStep(false);
  }

  async function sendCode() {
    const request = mode === 'register' ? requestRegistration : requestPasswordReset;
    await request({ email: email.trim() });
    setCodeStep(true);
    setNotice(mode === 'register' ? 'Письмо с кодом отправлено. Код действует 10 минут.' :
      'Если аккаунт с этой почтой существует, на неё придёт код. Код действует 10 минут.');
  }

  async function run(action) {
    setPending(true);
    setError('');
    try {
      await action();
    } catch (failure) {
      setError(failure.response?.data?.error || 'Не удалось выполнить запрос. Попробуйте ещё раз.');
    } finally {
      setPending(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    run(async () => {
      const address = email.trim();
      const password = fields.get('password');
      if (mode === 'login') {
        await login(address, password);
      } else if (!codeStep) {
        await sendCode();
      } else {
        if (password !== fields.get('confirmPassword')) {
          setError('Пароли не совпадают.');
          return;
        }
        const data = { email: address, code: fields.get('code').trim(), password };
        if (mode === 'register') {
          await confirmRegistration(data);
          switchMode('login', 'Почта подтверждена. Войди с новым паролем.');
        } else {
          await resetPassword(data);
          switchMode('login', 'Пароль изменён. Войди с новым паролем.');
        }
      }
    });
  }

  const button = mode === 'login' ? 'Войти' : !codeStep ? 'Получить код' :
    mode === 'register' ? 'Подтвердить регистрацию' : 'Сохранить новый пароль';

  return <main className="store-login">
    <section className="store-login-copy">
      <Link className="store-wordmark" to="/" aria-label="FoodBox, вернуться в каталог">food<span>box</span><i>.</i></Link>
      <h1>{headings[mode]}</h1>
      <form className="store-login-form" key={`${mode}-${codeStep}`} onSubmit={submit}>
        <label>Электронная почта
          <input type="email" name="email" autoComplete="email" value={email} required maxLength={254}
            readOnly={codeStep || pending} onChange={event => setEmail(event.target.value)} />
        </label>
        {notice && <p className="store-auth-notice" role="status">{notice}</p>}
        {codeStep && <label>Код из письма
          <input type="text" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
            pattern="[0-9]{6}" readOnly={pending} placeholder="6 цифр" required />
        </label>}
        {(mode === 'login' || codeStep) && <label>{mode === 'reset' ? 'Новый пароль' : 'Пароль'}
          <input type="password" name="password" readOnly={pending}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            minLength={codeStep ? 8 : undefined} required />
        </label>}
        {codeStep && <label>Повтори пароль
          <input type="password" name="confirmPassword" autoComplete="new-password" readOnly={pending} minLength={8} required />
        </label>}
        {error && <p className="store-error" role="alert">{error}</p>}
        <button type="submit" className="store-action" disabled={pending}>{pending ? 'Подождите…' : button}</button>
      </form>
      <div className="store-auth-actions">
        {mode === 'login' ? <>
          <button type="button" className="store-login-switch" disabled={pending} onClick={() => switchMode('register')}>Создать аккаунт</button>
          <button type="button" className="store-login-switch" disabled={pending} onClick={() => switchMode('reset')}>Забыли пароль?</button>
        </> : <>
          <button type="button" className="store-login-switch" disabled={pending} onClick={() => switchMode('login')}>Вернуться ко входу</button>
          {codeStep && <>
            <button type="button" className="store-login-switch" disabled={pending} onClick={() => run(sendCode)}>Отправить код ещё раз</button>
            <button type="button" className="store-login-switch" disabled={pending} onClick={() => switchMode(mode)}>Изменить почту</button>
          </>}
        </>}
      </div>
    </section>
    <div className="store-login-photo" aria-hidden="true" />
  </main>;
}
