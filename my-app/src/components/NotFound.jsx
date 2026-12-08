import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NotFound() {
  const { user } = useAuth();
  return <div className="store">
    <header className="store-width store-header">
      <Link to="/" className="store-wordmark" aria-label="FoodBox, главная">food<span>box</span><i>.</i></Link>
    </header>
    <main className="store-width store-not-found">
      <h1>Страница не найдена</h1>
      <p>Проверьте адрес страницы или вернитесь на главную.</p>
      <Link to="/" className="store-action">{user?.role === 'admin' ? 'К управлению боксами' : 'К каталогу'}</Link>
    </main>
  </div>;
}
